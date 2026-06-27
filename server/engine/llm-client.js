import { GoogleGenAI } from '@google/genai';
import config from '../config.js';

let aiClient = null;

function getClient() {
  if (!aiClient) {
    if (!config.geminiApiKey || config.geminiApiKey === 'your_api_key_here') {
      throw new Error(
        'GEMINI_API_KEY is not configured. Get your key at https://aistudio.google.com/apikey and add it to .env'
      );
    }
    aiClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return aiClient;
}

// ---------------------------------------------------------------------------
// Per-model sliding window rate limiter with concurrency lock
// Guarantees we stay within the RPM limits (15 RPM for primary, 30 RPM for lite)
// while allowing immediate parallel execution (bursting) when below limits.
// ---------------------------------------------------------------------------

const modelCallHistory = new Map(); // model -> [timestamps]
const modelCallQueue = new Map();   // model -> Promise chain

function getModelRpmLimit(model) {
  if (config.geminiMaxRpm) return config.geminiMaxRpm;
  // If the model name has 'lite', use 30 RPM limit, otherwise 15 RPM limit
  return model.includes('lite') ? 30 : 15;
}

function getMinDelayMs(model) {
  // If the user has overridden the RPM (e.g. they are on Paid tier with 100+ RPM), disable delays
  if (config.geminiMaxRpm && config.geminiMaxRpm >= 100) return 0;
  // Free tier: enforce a 2.5s gap between requests to avoid concurrent burst 429 errors
  return 2500;
}

/**
 * Wait if needed to respect per-model rate limits.
 * Uses a queued sliding window check to avoid race conditions.
 */
async function waitForRateLimit(model) {
  const maxRpm = getModelRpmLimit(model);
  const minDelayMs = getMinDelayMs(model);
  
  // Chain checks using a queue to serialize rate limit verification and timestamp logging
  const currentQueue = modelCallQueue.get(model) || Promise.resolve();
  
  let release;
  const nextInQueue = new Promise((resolve) => {
    release = resolve;
  });
  modelCallQueue.set(model, currentQueue.then(() => nextInQueue));

  await currentQueue;

  try {
    const now = Date.now();
    let history = modelCallHistory.get(model) || [];

    // Clean old entries (older than 60s)
    history = history.filter((t) => now - t < 60000);

    // 1. Check sliding window RPM limit
    if (history.length >= maxRpm) {
      // RPM cap reached. Wait until the oldest call falls outside the 60s window.
      const oldestCall = history[0];
      const waitTime = 60000 - (now - oldestCall) + 200; // 200ms buffer

      if (waitTime > 0) {
        console.log(`  ⏳ Rate limiter (${model}): limit of ${maxRpm} RPM reached. Pausing for ${Math.round(waitTime / 1000)}s...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
      
      // Re-clean history after wait
      const afterWaitNow = Date.now();
      history = history.filter((t) => afterWaitNow - t < 60000);
    }

    // 2. Check spacing delay (to prevent concurrent bursting on Free tier)
    if (minDelayMs > 0 && history.length > 0) {
      const lastCall = history[history.length - 1];
      const elapsed = Date.now() - lastCall;
      if (elapsed < minDelayMs) {
        const waitTime = minDelayMs - elapsed;
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }

    history.push(Date.now());
    modelCallHistory.set(model, history);
  } finally {
    release(); // Let next request proceed
  }
}

/**
 * Extract the retryDelay (in ms) from a Google API rate-limit error, if present.
 * Google returns errors like: { details: [{ "@type": "...RetryInfo", "retryDelay": "52s" }] }
 */
function parseRetryDelay(err) {
  try {
    // Try to find retryDelay in parsed error details
    const details = err?.errorDetails || err?.details || [];
    for (const detail of details) {
      if (detail?.retryDelay) {
        const seconds = parseInt(detail.retryDelay, 10);
        if (!isNaN(seconds)) return seconds * 1000;
      }
    }
    // Try raw message JSON
    const match = err?.message?.match(/"retryDelay":"(\d+)s"/);
    if (match) return parseInt(match[1], 10) * 1000;
  } catch {}
  return null;
}

/**
 * Call Gemini with structured JSON output.
 *
 * @param {object} options
 * @param {string} options.systemPrompt - System instruction for the model
 * @param {string} options.userPrompt - User-facing prompt content
 * @param {object} options.responseSchema - JSON schema for structured output
 * @param {number} [options.temperature=0.3] - Temperature (low for consistency)
 * @param {number} [options.maxRetries=5] - Max retry attempts on failure
 * @param {string} [options.model] - Model override (defaults to config.geminiModel)
 * @returns {Promise<{parsed: object, rawText: string, usage: object}>}
 */
export async function callLLM({
  systemPrompt,
  userPrompt,
  responseSchema,
  temperature = 0.3,
  maxRetries = 5,
  model,
}) {
  const client = getClient();
  const targetModel = model || config.geminiModel;
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Respect rate limits before each attempt
      await waitForRateLimit(targetModel);

      const requestConfig = {
        systemInstruction: systemPrompt,
        temperature,
      };

      // Add structured output config if schema provided
      if (responseSchema) {
        requestConfig.responseMimeType = 'application/json';
        requestConfig.responseSchema = responseSchema;
      }

      const response = await client.models.generateContent({
        model: targetModel,
        contents: userPrompt,
        config: requestConfig,
      });

      const rawText = response.text;

      // Parse JSON response
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (parseErr) {
        throw new Error(`Failed to parse LLM JSON response: ${parseErr.message}\nRaw: ${rawText.substring(0, 500)}`);
      }

      // Extract usage metadata if available
      const usage = {
        totalTokens: response.usageMetadata?.totalTokenCount || 0,
        promptTokens: response.usageMetadata?.promptTokenCount || 0,
        completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
      };

      return { parsed, rawText, usage };
    } catch (err) {
      lastError = err;

      // Don't retry on auth errors or missing API key
      if (err.message.includes('API_KEY') || err.message.includes('PERMISSION_DENIED')) {
        throw err;
      }

      // Rate limit — use retryDelay from Google's response if available, else fallback
      if (err.status === 429 || err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
        const apiRetryMs = parseRetryDelay(err);
        // Use API-specified delay if available; else scale: 20s, 35s, 55s, 65s, 65s
        const waitMs = apiRetryMs ?? Math.min(20000 + (attempt - 1) * 15000, 65000);
        console.warn(`Rate limited (attempt ${attempt}/${maxRetries}). Waiting ${Math.round(waitMs / 1000)}s (from API: ${apiRetryMs != null})...`);
        await new Promise((resolve) => setTimeout(resolve, waitMs + 2000)); // +2s safety buffer
        continue;
      }

      // Other errors — retry with shorter backoff
      if (attempt < maxRetries) {
        const waitMs = Math.pow(2, attempt) * 500;
        console.warn(`LLM call failed (attempt ${attempt}/${maxRetries}): ${err.message}. Retrying in ${waitMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }
    }
  }

  throw new Error(`LLM call failed after ${maxRetries} attempts: ${lastError?.message}`);
}

/**
 * Convenience wrapper to call the lite model (flash-lite).
 * Use for structured extraction tasks that don't need heavy reasoning.
 *
 * @param {object} options - Same as callLLM options (model is overridden)
 * @returns {Promise<{parsed: object, rawText: string, usage: object}>}
 */
export async function callLLMLite(options) {
  return callLLM({
    ...options,
    model: config.geminiModelLite,
  });
}
