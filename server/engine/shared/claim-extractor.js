import { callLLMLite } from '../llm-client.js';

// ---------------------------------------------------------------------------
// Claim Extraction — Decomposes text into atomic, verifiable claims
// Uses flash-lite (structured extraction, no complex reasoning needed)
// ---------------------------------------------------------------------------

const EXTRACTION_SYSTEM_PROMPT = `You are a precise claim extraction engine. Your job is to decompose a piece of text into its atomic factual claims, assertions, and metrics.

Rules:
- Extract EVERY specific claim, assertion, metric, or factual statement.
- Each claim should be a single, self-contained statement that can be independently verified.
- Do NOT rephrase or interpret — extract the claim as closely to the original wording as possible.
- Tag each claim with a type: technical, market, financial, team, product, or metric.
- Note the approximate location (e.g., "paragraph 1", "introduction", "technical section").
- Do NOT include opinions, subjective descriptions, or filler text as claims.
- Focus on statements that ARE verifiable or falsifiable.`;

const EXTRACTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          text: { type: 'string' },
          type: { type: 'string' },
          location: { type: 'string' },
        },
        required: ['id', 'text', 'type', 'location'],
      },
    },
    total_claims: { type: 'integer' },
  },
  required: ['claims', 'total_claims'],
};

/**
 * Extract atomic claims from text.
 *
 * @param {string} text - The submission or pitch text to decompose
 * @param {string} context - Additional context (e.g., "hackathon submission" or "startup pitch")
 * @returns {Promise<{claims: Array, totalClaims: number, usage: object}>}
 */
export async function extractClaims(text, context = 'submission') {
  console.log(`  🔍 Extracting claims from ${context}...`);

  const userPrompt = `## ${context === 'pitch' ? 'Startup Pitch' : 'Hackathon Submission'}
${text}

Extract all factual claims, assertions, metrics, and specific statements from this text. Assign each claim a unique ID (c1, c2, c3, ...).`;

  const { parsed, usage } = await callLLMLite({
    systemPrompt: EXTRACTION_SYSTEM_PROMPT,
    userPrompt,
    responseSchema: EXTRACTION_RESPONSE_SCHEMA,
    temperature: 0.1, // Very low — extraction should be deterministic
  });

  console.log(`  ✓ Extracted ${parsed.total_claims} claims`);

  return {
    claims: parsed.claims,
    totalClaims: parsed.total_claims,
    usage,
  };
}

// ---------------------------------------------------------------------------
// Claim Verification — Cross-validates claims for consistency & evidence
// Uses flash-lite (structured analysis, pattern matching)
// ---------------------------------------------------------------------------

const VERIFICATION_SYSTEM_PROMPT = `You are a claim verification engine. You analyze a set of extracted claims from a document and assess each one.

Rules:
- For each claim, determine its status:
  - "credible": The claim is specific, internally consistent, and supported by details in the text.
  - "unsubstantiated": The claim makes a specific assertion but provides no supporting evidence, data, or reasoning.
  - "contradictory": The claim contradicts another claim in the same document. Specify which claim it contradicts.
  - "vague": The claim is too vague to meaningfully evaluate (e.g., "our solution is innovative").
- Be rigorous: a claim like "we handle 10K requests/sec" is unsubstantiated unless the text explains HOW.
- A claim like "we have 15 pilot users" is credible if stated as a fact (it's a self-reported metric).
- Look specifically for CONTRADICTIONS between claims (e.g., "low cost" + "premium pricing").`;

const VERIFICATION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    verified_claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string' },
          reason: { type: 'string' },
          contradicts: { type: 'string' },
        },
        required: ['id', 'status', 'reason'],
      },
    },
    summary: {
      type: 'object',
      properties: {
        credible: { type: 'integer' },
        unsubstantiated: { type: 'integer' },
        contradictory: { type: 'integer' },
        vague: { type: 'integer' },
      },
      required: ['credible', 'unsubstantiated', 'contradictory', 'vague'],
    },
  },
  required: ['verified_claims', 'summary'],
};

/**
 * Verify a set of extracted claims for consistency and evidence strength.
 *
 * @param {Array} claims - Claims from extractClaims()
 * @param {string} originalText - The original text (for reference)
 * @returns {Promise<{verifiedClaims: Array, summary: object, usage: object}>}
 */
export async function verifyClaims(claims, originalText) {
  console.log(`  🔎 Verifying ${claims.length} claims for consistency...`);

  const claimsText = claims.map((c) => `[${c.id}] (${c.type}) "${c.text}"`).join('\n');

  const userPrompt = `## Original Text
${originalText}

## Extracted Claims
${claimsText}

Verify each claim. Check for internal consistency, evidence strength, contradictions, and vagueness.`;

  const { parsed, usage } = await callLLMLite({
    systemPrompt: VERIFICATION_SYSTEM_PROMPT,
    userPrompt,
    responseSchema: VERIFICATION_RESPONSE_SCHEMA,
    temperature: 0.1,
  });

  const { summary } = parsed;
  console.log(`  ✓ Verification complete: ${summary.credible} credible, ${summary.unsubstantiated} unsubstantiated, ${summary.contradictory} contradictory, ${summary.vague} vague`);

  return {
    verifiedClaims: parsed.verified_claims,
    summary: parsed.summary,
    usage,
  };
}

/**
 * Run the full claim analysis pipeline: extract → verify.
 *
 * @param {string} text - Text to analyze
 * @param {string} context - "submission" or "pitch"
 * @returns {Promise<{claims: Array, verifiedClaims: Array, summary: object, totalClaims: number, usage: object}>}
 */
export async function analyzeClaimsFromText(text, context = 'submission') {
  // Step 1: Extract
  const extraction = await extractClaims(text, context);

  // Step 2: Verify
  const verification = await verifyClaims(extraction.claims, text);

  const totalUsage = {
    totalTokens: (extraction.usage.totalTokens || 0) + (verification.usage.totalTokens || 0),
  };

  return {
    claims: extraction.claims,
    verifiedClaims: verification.verifiedClaims,
    summary: verification.summary,
    totalClaims: extraction.totalClaims,
    usage: totalUsage,
  };
}
