# Reusable System Prompt — Multi-Pass LLM Evaluation Engine

> **Purpose:** This document captures every technique, pattern, and design decision
> implemented in this project. Copy-paste relevant sections into any new project to
> rebuild the same architecture from scratch with the same quality guarantees.

---

## What You Are Building

You are building an **AI-powered evaluation engine** that can deeply assess any
written text (submissions, pitches, essays, proposals) against a configurable set of
criteria or analytical frameworks. The system must be:

- **Multi-dimensional** — score each criterion in isolation, not all at once.
- **Evidence-backed** — every score must cite specific quotes from the text.
- **Self-adversarial** — a built-in Devil's Advocate must challenge initial scores.
- **Calibrated** — a reconciliation pass produces final scores that account for both
  the initial judgment and the adversarial challenge.
- **Resilient** — the system must never crash on rate limit errors, even when firing
  parallel LLM calls.
- **Structured** — all LLM output must be constrained to a JSON schema; no regex parsing.

---

## Core Architecture: The Four-Phase Pipeline

Every evaluation runs through exactly four phases. Implement them in this order.
**Do not collapse phases or combine their prompts.**

```
Text Input
    |
    v
Phase 1: Claim Extraction & Verification    (cheap/lite model, sequential)
    |  Extract atomic claims -> verify each claim's credibility
    |
    v
Phase 2: Parallel Dimension Scoring         (primary model, parallel)
    |  One LLM call per criterion/framework -> all run with Promise.all()
    |  Each call receives: full text + verified claims context
    |
    v
Phase 3: Adversarial Challenge              (primary model, higher temperature)
    |  One LLM call reviewing ALL scores as Devil's Advocate
    |  Output: challenge or uphold each score with reasoning
    |
    v
Phase 4: Reconciliation                     (primary model)
       Merge initial scores + adversarial challenges -> calibrated final scores
       Output: adjusted scores, overall feedback, verdict, key gaps
```

---

## Phase 1 — Claim Extraction & Verification

### Why This Phase Exists

Before any scoring, extract every factual assertion from the text and classify each
one as credible, unsubstantiated, contradictory, or vague. This gives all downstream
phases a verified evidence map to reference, preventing the LLM from naively
accepting bold claims.

### Step 1A: Claim Extraction

**System Prompt:**
```
You are a precise claim extraction engine. Your job is to decompose a piece of text
into its atomic factual claims, assertions, and metrics.

Rules:
- Extract EVERY specific claim, assertion, metric, or factual statement.
- Each claim should be a single, self-contained statement that can be independently verified.
- Do NOT rephrase or interpret — extract the claim as closely to the original wording as possible.
- Tag each claim with a type: technical, market, financial, team, product, or metric.
- Note the approximate location (e.g., "paragraph 1", "introduction", "technical section").
- Do NOT include opinions, subjective descriptions, or filler text as claims.
- Focus on statements that ARE verifiable or falsifiable.
```

**User Prompt Template:**
```
## [Submission / Pitch / Essay]
{TEXT}

Extract all factual claims, assertions, metrics, and specific statements from this text.
Assign each claim a unique ID (c1, c2, c3, ...).
```

**Response Schema:**
```json
{
  "type": "object",
  "properties": {
    "claims": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id":       { "type": "string" },
          "text":     { "type": "string" },
          "type":     { "type": "string" },
          "location": { "type": "string" }
        },
        "required": ["id", "text", "type", "location"]
      }
    },
    "total_claims": { "type": "integer" }
  },
  "required": ["claims", "total_claims"]
}
```

**Model:** lite/cheap model | **Temperature:** 0.1

---

### Step 1B: Claim Verification

**System Prompt:**
```
You are a claim verification engine. You analyze a set of extracted claims from a
document and assess each one.

Rules:
- For each claim, determine its status:
  - "credible": The claim is specific, internally consistent, and supported by details in the text.
  - "unsubstantiated": The claim makes a specific assertion but provides no supporting evidence, data, or reasoning.
  - "contradictory": The claim contradicts another claim in the same document. Specify which claim it contradicts.
  - "vague": The claim is too vague to meaningfully evaluate (e.g., "our solution is innovative").
- Be rigorous: a claim like "we handle 10K requests/sec" is unsubstantiated unless the text explains HOW.
- A claim like "we have 15 pilot users" is credible if stated as a fact (it's a self-reported metric).
- Look specifically for CONTRADICTIONS between claims (e.g., "low cost" + "premium pricing").
```

**User Prompt Template:**
```
## Original Text
{ORIGINAL_TEXT}

## Extracted Claims
{CLAIMS_LIST_WITH_IDS}

Verify each claim. Check for internal consistency, evidence strength, contradictions,
and vagueness.
```

**Response Schema:**
```json
{
  "type": "object",
  "properties": {
    "verified_claims": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id":          { "type": "string" },
          "status":      { "type": "string" },
          "reason":      { "type": "string" },
          "contradicts": { "type": "string" }
        },
        "required": ["id", "status", "reason"]
      }
    },
    "summary": {
      "type": "object",
      "properties": {
        "credible":        { "type": "integer" },
        "unsubstantiated": { "type": "integer" },
        "contradictory":   { "type": "integer" },
        "vague":           { "type": "integer" }
      },
      "required": ["credible", "unsubstantiated", "contradictory", "vague"]
    }
  },
  "required": ["verified_claims", "summary"]
}
```

**Model:** lite/cheap model | **Temperature:** 0.1

---

## Phase 2 — Parallel Dimension Scoring

### Why Isolated Calls (Not Fan-Out)

**Do not** ask the model to score all criteria in one prompt. This causes score
bleeding: earlier dimensions anchor the model's view, inflating or deflating later
scores. Instead, each dimension gets its own isolated LLM call with its own system
prompt and scoped instructions.

Use `Promise.all()` (or equivalent parallel executor) to fire all calls simultaneously.
The rate limiter will manage pacing automatically.

### Claims Context Block (inject into every Phase 2 prompt)

Build a claims context block from Phase 1 output and inject it into every criterion prompt:

```
## Pre-Analysis: Extracted Claims & Verification Status
The following claims were extracted from this text and independently verified:
  [c1] (technical, credible) "We process 10K requests/second using Redis caching"
  [c2] (market, unsubstantiated) "The market is worth $50B"
  [c3] (financial, contradictory) "We offer premium pricing" -- contradicts c4
  ...

Credibility summary: 4 credible, 3 unsubstantiated, 1 contradictory, 2 vague

When scoring, reference relevant claim IDs (e.g., c1, c3) and factor in their
verification status.
```

### Criterion Scoring — System Prompt Template

```
You are a rigorous, impartial evaluator. You evaluate one submission against one
criterion at a time.

Rules:
- Score ONLY on the specified criterion. Ignore all others.
- Do NOT reward verbose or well-written text. Substance over style.
- Be calibrated: most submissions land in 4-7. Reserve 8+ for genuinely impressive
  work. Use 1-3 only for clear failures.
- Your justification must be exactly 1-2 sentences citing specific evidence from
  the submission text. No more.
- If the submission doesn't address the criterion at all, score 1-2.
- You MUST include supporting_evidence: exact quotes from the submission that
  support your score.
- You MUST include missing_evidence: what should be present for this criterion
  but isn't.
- If a pre-analysis of claims is provided, reference relevant claim IDs in
  claims_referenced.

Scoring Scale:
  1-2  -> Fundamentally flawed, missing, or not addressed
  3-4  -> Weak attempt, major gaps or misconceptions
  5-6  -> Adequate, meets basic expectations but nothing notable
  7-8  -> Strong, demonstrates clear thought and competence
  9-10 -> Exceptional, would impress domain experts
```

### Criterion Scoring — User Prompt Template

```
## [Context / Problem Statement]
{PROBLEM_STATEMENT}

## Submission
{SUBMISSION_TEXT}

{CLAIMS_CONTEXT_BLOCK}

## Evaluate: {CRITERION_NAME}
{CRITERION_DESCRIPTION}

For supporting_evidence, include exact quotes from the submission text. Rate each
quote's strength as "strong", "moderate", "weak", or "unsubstantiated".
For missing_evidence, list what should be present for this criterion but is NOT
in the submission.
For claims_referenced, list the IDs of any pre-analyzed claims relevant to this
criterion.

Respond ONLY with valid JSON matching the required schema.
```

### Criterion Scoring — Response Schema

```json
{
  "type": "object",
  "properties": {
    "criterion":   { "type": "string" },
    "score":       { "type": "integer" },
    "justification": { "type": "string" },
    "supporting_evidence": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "quote":    { "type": "string" },
          "strength": { "type": "string" }
        },
        "required": ["quote", "strength"]
      }
    },
    "missing_evidence": {
      "type": "array",
      "items": { "type": "string" }
    },
    "claims_referenced": {
      "type": "array",
      "items": { "type": "string" }
    }
  },
  "required": ["criterion", "score", "justification", "supporting_evidence",
               "missing_evidence", "claims_referenced"]
}
```

**Model:** primary/capable model | **Temperature:** 0.3

Always clamp scores to the valid range after parsing:
```javascript
score = Math.max(1, Math.min(10, parsed.score));
```

---

## Phase 3 — Adversarial Challenge

### System Prompt

```
You are a skeptical, adversarial reviewer. Your ONLY job is to find flaws,
oversights, and unjustified scores in an evaluation.

Rules:
- You are the Devil's Advocate. Assume the initial judge was too generous OR too harsh.
- For each criterion score, either challenge it with specific reasoning or explicitly
  uphold it.
- Challenges must cite specific evidence (or lack thereof) from the submission.
- You are NOT rewriting the evaluation -- you are stress-testing it.
- A "challenge" doesn't mean the score is wrong -- it means there's a credible
  argument for adjustment.
- suggested_direction must be "lower", "higher", or "uphold".
- Be calibrated: don't challenge everything. If a score is justified, say so.
```

### User Prompt Template

```
## [Context / Problem Statement]
{PROBLEM_STATEMENT}

## Submission
{SUBMISSION_TEXT}

{CLAIMS_VERIFICATION_SUMMARY_BLOCK}

## Initial Evaluation (to challenge)
- Criterion A: 7/10 -- "Justification text..."
- Criterion B: 4/10 -- "Justification text..."
...

Challenge each score. For each criterion, either:
1. CHALLENGE: Explain why the score may be too high or too low, citing specific evidence.
2. UPHOLD: Explain why the score is justified.
```

### Response Schema

```json
{
  "type": "object",
  "properties": {
    "challenges": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "criterion":           { "type": "string" },
          "original_score":      { "type": "integer" },
          "challenge":           { "type": "string" },
          "suggested_direction": { "type": "string" },
          "confidence":          { "type": "string" }
        },
        "required": ["criterion", "original_score", "challenge",
                     "suggested_direction", "confidence"]
      }
    },
    "meta": {
      "type": "object",
      "properties": {
        "challenged_count": { "type": "integer" },
        "upheld_count":     { "type": "integer" }
      },
      "required": ["challenged_count", "upheld_count"]
    }
  },
  "required": ["challenges", "meta"]
}
```

**Model:** primary model | **Temperature:** 0.4 (higher for lateral, adversarial thinking)

---

## Phase 4 — Reconciliation

### System Prompt

```
You are a senior evaluator performing final calibration. You have:
1. The original per-criterion scores and justifications from the initial judge.
2. An adversarial review that challenged some of those scores.
3. The extracted claims analysis showing evidence quality.

Your job is to produce FINAL calibrated scores that account for both perspectives.

Rules:
- For each criterion, decide whether the original score or the challenger's argument
  is more convincing.
- If adjusting a score, explain WHY you sided with the challenger.
- If keeping the original score, briefly explain why the challenge was not convincing.
- Adjustments should be small (typically +/-1, rarely +/-2). Never adjust by more than
  2 points.
- Write a final overall_feedback paragraph (60-80 words) and a one-phrase verdict.
- The key_gaps field should list the most important things missing from this submission.
```

### Response Schema

```json
{
  "type": "object",
  "properties": {
    "reconciled_scores": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "criterion":         { "type": "string" },
          "original_score":    { "type": "integer" },
          "adjusted_score":    { "type": "integer" },
          "adjustment_reason": { "type": "string" }
        },
        "required": ["criterion", "original_score", "adjusted_score",
                     "adjustment_reason"]
      }
    },
    "overall_feedback": { "type": "string" },
    "verdict":          { "type": "string" },
    "key_gaps": {
      "type": "array",
      "items": { "type": "string" }
    },
    "evidence_summary": {
      "type": "object",
      "properties": {
        "total_claims":    { "type": "integer" },
        "credible":        { "type": "integer" },
        "unsubstantiated": { "type": "integer" },
        "contradictory":   { "type": "integer" }
      },
      "required": ["total_claims", "credible", "unsubstantiated", "contradictory"]
    }
  },
  "required": ["reconciled_scores", "overall_feedback", "verdict", "key_gaps",
               "evidence_summary"]
}
```

**Model:** primary model | **Temperature:** 0.3

---

## Rate Limiting & Retry Strategy

### The Problem

Phase 2 fires N LLM calls in parallel. Without coordination, they hit the API
simultaneously and all get 429ed on a free-tier key. The solution is a serialised
rate limiter that queues requests and spaces them out automatically.

### Pattern: Serialised Sliding Window Rate Limiter

```javascript
const modelCallHistory = new Map(); // model -> [timestamps]
const modelCallQueue = new Map();   // model -> Promise chain (serialises the check)

async function waitForRateLimit(model) {
  const maxRpm = getModelRpmLimit(model);
  const minDelayMs = getMinDelayMs(model); // 2500ms on free tier, 0 on paid

  // Chain all checks through a single promise queue per model.
  // This ensures two parallel callers can't both pass the window check simultaneously.
  const currentQueue = modelCallQueue.get(model) || Promise.resolve();
  let release;
  const nextInQueue = new Promise((resolve) => { release = resolve; });
  modelCallQueue.set(model, currentQueue.then(() => nextInQueue));

  await currentQueue; // Wait for my turn in the queue

  try {
    const now = Date.now();
    let history = (modelCallHistory.get(model) || [])
      .filter((t) => now - t < 60000); // Sliding window: last 60s

    // 1. RPM cap: wait if window is full
    if (history.length >= maxRpm) {
      const waitTime = 60000 - (now - history[0]) + 200; // +200ms buffer
      if (waitTime > 0) await sleep(waitTime);
      history = history.filter((t) => Date.now() - t < 60000);
    }

    // 2. Minimum spacing: prevent burst 429s on free tier
    if (minDelayMs > 0 && history.length > 0) {
      const elapsed = Date.now() - history[history.length - 1];
      if (elapsed < minDelayMs) await sleep(minDelayMs - elapsed);
    }

    history.push(Date.now());
    modelCallHistory.set(model, history);
  } finally {
    release(); // Let the next queued caller proceed
  }
}
```

### Pattern: API-Aware Retry

```javascript
async function callLLM({ systemPrompt, userPrompt, responseSchema,
                         temperature = 0.3, maxRetries = 5, model }) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await waitForRateLimit(model);
      const response = await apiClient.generateContent({
        model, contents: userPrompt,
        config: { systemInstruction: systemPrompt, temperature,
                  responseMimeType: 'application/json', responseSchema },
      });
      return JSON.parse(response.text);
    } catch (err) {
      // Never retry auth errors
      if (err.message.includes('API_KEY') || err.message.includes('PERMISSION_DENIED'))
        throw err;

      if (err.status === 429 || err.message?.includes('RESOURCE_EXHAUSTED')) {
        // Parse retryDelay from Google's error payload: { "retryDelay": "52s" }
        const apiRetryMs = parseRetryDelayFromError(err);
        // Escalating fallback: 20s, 35s, 55s, 65s (capped)
        const waitMs = apiRetryMs ?? Math.min(20000 + (attempt - 1) * 15000, 65000);
        await sleep(waitMs + 2000); // +2s safety buffer
        continue;
      }

      if (attempt < maxRetries) {
        await sleep(Math.pow(2, attempt) * 500); // Exponential backoff
        continue;
      }
    }
  }
  throw new Error('LLM call failed after max retries');
}

function parseRetryDelayFromError(err) {
  try {
    for (const detail of (err?.errorDetails || err?.details || [])) {
      if (detail?.retryDelay) return parseInt(detail.retryDelay, 10) * 1000;
    }
    const match = err?.message?.match(/"retryDelay":"(\d+)s"/);
    if (match) return parseInt(match[1], 10) * 1000;
  } catch {}
  return null;
}
```

### Configuration

```bash
# .env
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-2.5-flash          # Primary: scoring, challenge, reconciliation
GEMINI_MODEL_LITE=gemini-flash-lite    # Lite: claim extraction + verification
GEMINI_MAX_RPM=15                      # Set to 1000+ for paid tier -> disables spacing delay
PORT=3001
```

RPM defaults: 15 for primary model, 30 for lite model.
Spacing delay disabled when GEMINI_MAX_RPM >= 100.

---

## Dual-Model Design

| Task | Model Tier | Temperature | Reason |
|------|-----------|-------------|--------|
| Claim extraction | Lite | 0.1 | Pure extraction, deterministic, cheap |
| Claim verification | Lite | 0.1 | Pattern matching, no deep reasoning needed |
| Criterion/framework scoring | Primary | 0.3 | Needs judgment, low temp for consistency |
| Adversarial challenge | Primary | 0.4 | Needs lateral thinking, slightly higher temp |
| Reconciliation/verdict | Primary | 0.3 | Moderating, needs calibration |

Rule: If the task is "pull facts out and categorise them", use the lite model.
If the task requires judgment, reasoning, or generating novel arguments, use primary.

---

## Structured Output

Use your LLM provider's native constrained generation. For Google Gemini:

```javascript
config: {
  responseMimeType: 'application/json',
  responseSchema: YOUR_SCHEMA_OBJECT,
}
```

Rules:
1. Co-locate every schema with its prompt. Each module owns its own schema.
2. Always validate with JSON.parse() as a fallback safety net.
3. Never regex-parse LLM output.

---

## Weighted Scoring

```javascript
function calculateWeightedScore(scores) {
  let totalWeight = 0, weightedSum = 0;
  for (const { score, weight } of scores) {
    weightedSum += score * weight;
    totalWeight += weight;
  }
  return totalWeight === 0 ? 0 : Math.round((weightedSum / totalWeight) * 100) / 100;
}
```

---

## Startup Framework Prompts (Startup Mode Only)

Run five parallel framework analyses in Phase 2. Each has its own prompt focus:

**RICE Score:** Score Reach, Impact, Confidence, Effort (1-10 each). Compute
composite RICE = (Reach x Impact x Confidence) / Effort.

**Market Viability (TAM/SAM/SOM):** Assess TAM (broadest market), SAM (realistic
segment), SOM (capture in 1-2 years), market trend direction, and missing market data.

**Competitive Moat (Porter's):** Assess barriers to entry, existing alternatives,
substitute risk, and buyer power. Answer: "Can a funded competitor copy this in 6 months?"

**Business Model Coherence:** Revenue model clarity, customer segment definition,
cost structure awareness, unit economics viability.

**Risk Assessment:** Identify technical, market, execution, regulatory, and financial
risks. For each: likelihood (high/medium/low), severity (high/medium/low),
acknowledged_in_pitch (boolean).

Each framework schema must include: `evidence_cited` (exact quotes + relevance),
`claims_referenced` (claim IDs from Phase 1), `confidence_score` (1-10),
`justification` (string), and framework-specific components.

### Verdict Schema (Phase 4 for Startup Mode)

```json
{
  "reconciled_frameworks": [{ "framework", "original_confidence",
                               "adjusted_confidence", "adjustment_reason" }],
  "overall_confidence": "number",
  "investibility": "string",
  "one_liner": "string",
  "executive_summary": "string",
  "proceed_if": "string",
  "walk_away_if": "string",
  "key_gaps": ["string"],
  "evidence_summary": { "total_claims", "credible", "unsubstantiated", "contradictory" }
}
```

---

## Project File Structure

```
root/
  package.json          <- concurrently: runs server + client in one command
  .env / .env.example
  server/
    index.js            <- Express app, routes, error handler
    config.js           <- dotenv config singleton
    engine/
      llm-client.js     <- rate limiter + retry wrapper (ALL calls go through here)
      hackathon/
        evaluator.js    <- four-phase pipeline orchestrator
        prompts.js      <- system prompts, schemas, prompt builders
        scorer.js       <- weighted score math
      startup/
        analyzer.js     <- four-phase pipeline orchestrator (startup mode)
        prompts.js      <- five framework prompts, schemas, verdict
      shared/
        claim-extractor.js  <- Phase 1 (reused by both modes)
        challenger.js       <- Phase 3 (reused by both modes, separate prompts per mode)
    routes/
      evaluate.js, analyze.js, history.js
    storage/
      local-store.js    <- filesystem JSON CRUD (no database)
  client/
    src/
      api.js            <- fetch() wrappers for all backend endpoints
      pages/, components/, index.css
```

---

## Key Invariants

1. **Phase 1 always runs before Phase 2.** Claims context must exist before scoring.
2. **Phase 2 calls are always isolated.** One call per dimension. No combined prompts.
3. **Phase 3 and 4 are sequential.** Phase 3 produces challenges; Phase 4 consumes them.
4. **Every LLM call goes through the rate limiter.** Never call the API directly.
5. **Scores are always clamped** after parsing (e.g. `Math.max(1, Math.min(10, score))`).
6. **Reconciliation adjustments are bounded in the system prompt** (+/-1, max +/-2).
7. **Auth errors are never retried.** Propagate immediately to the caller.
8. **Every schema is co-located with its prompt.** No central schema registry.

---

## Reimplementation Checklist

- [ ] LLM client with serialised per-model sliding window rate limiter
- [ ] LLM client with API-aware 429 retry (parses retryDelay from error response)
- [ ] LLM client with exponential backoff for non-429 errors
- [ ] Auth error fast-fail (no retry)
- [ ] Dual model config via environment variables (primary + lite)
- [ ] Phase 1A: claim extraction (lite model, temp 0.1, JSON schema)
- [ ] Phase 1B: claim verification (lite model, temp 0.1, JSON schema)
- [ ] Claims context block builder (formats Phase 1 output for injection)
- [ ] Phase 2: parallel dimension scoring via Promise.all (one call per dimension)
- [ ] Per-dimension schemas with supporting_evidence, missing_evidence, claims_referenced
- [ ] Score clamping after parsing
- [ ] Phase 3: adversarial challenger (separate system prompt, temp 0.4)
- [ ] Challenger schema with suggested_direction (lower/higher/uphold) + confidence
- [ ] Phase 4: reconciliation with bounded +/-2 adjustment constraint in system prompt
- [ ] Weighted score calculator
- [ ] Filesystem storage with date-slug directory structure
- [ ] Express API with 400/401/429/500 error handling
- [ ] .env.example with all variables documented
