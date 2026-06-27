/**
 * Hackathon evaluation prompt templates and JSON schemas.
 *
 * Each criterion gets its own isolated LLM call to prevent score bleeding.
 * Enhanced with evidence extraction, claim referencing, and reconciliation.
 */

// System prompt shared across all hackathon criterion evaluations
export const HACKATHON_SYSTEM_PROMPT = `You are a rigorous, impartial hackathon judge. You evaluate one submission against one criterion at a time.

Rules:
- Score ONLY on the specified criterion. Ignore all others.
- Do NOT reward verbose or well-written text. Substance over style.
- Be calibrated: most submissions land in 4-7. Reserve 8+ for genuinely impressive work. Use 1-3 only for clear failures.
- Your justification must be exactly 1-2 sentences citing specific evidence from the submission text. No more.
- If the submission doesn't address the criterion at all, score 1-2.
- You MUST include supporting_evidence: exact quotes from the submission that support your score.
- You MUST include missing_evidence: what should be present for this criterion but isn't.
- If a pre-analysis of claims is provided, reference relevant claim IDs in claims_referenced.

Scoring Scale:
  1-2  → Fundamentally flawed, missing, or not addressed
  3-4  → Weak attempt, major gaps or misconceptions
  5-6  → Adequate, meets basic expectations but nothing notable
  7-8  → Strong, demonstrates clear thought and competence
  9-10 → Exceptional, would impress domain experts`;

// JSON schema for criterion evaluation response (enhanced with evidence)
export const CRITERION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    criterion: { type: 'string' },
    score: { type: 'integer' },
    justification: { type: 'string' },
    supporting_evidence: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          quote: { type: 'string' },
          strength: { type: 'string' },
        },
        required: ['quote', 'strength'],
      },
    },
    missing_evidence: {
      type: 'array',
      items: { type: 'string' },
    },
    claims_referenced: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['criterion', 'score', 'justification', 'supporting_evidence', 'missing_evidence', 'claims_referenced'],
};

// Default criteria with descriptions (used when judge doesn't customize)
export const DEFAULT_CRITERIA = [
  {
    name: 'Problem Understanding',
    description:
      'Does this submission demonstrate a clear understanding of the problem? Does it correctly identify the core challenge, address the right audience, and acknowledge stated constraints? Or does it solve a different problem?',
    weight: 2.0,
  },
  {
    name: 'Solution Quality',
    description:
      'Is the proposed solution logically sound and well-structured? Does the approach follow from the problem? Is the architecture coherent? Do the technical choices fit the problem? Does it solve rather than just describe?',
    weight: 2.0,
  },
  {
    name: 'Innovation & Creativity',
    description:
      'Does this offer a novel or creative approach? Is there a unique angle or unexpected combination of ideas? Note: novelty must also be sensible — creative but impractical scores low.',
    weight: 1.5,
  },
  {
    name: 'Feasibility & Practicality',
    description:
      'Could this realistically be built and deployed? Are technical assumptions realistic? Does it rely on accessible technology? Are scale and cost estimates reasonable? Flag hand-waving.',
    weight: 1.5,
  },
  {
    name: 'Completeness & Depth',
    description:
      'Has the team thought through this thoroughly? Are edge cases considered? Failure modes? User experience? Scalability? Or is it surface-level?',
    weight: 1.0,
  },
];

/**
 * Build the user prompt for a single criterion evaluation.
 * Enhanced to include claims analysis context when available.
 *
 * @param {string} problemStatement
 * @param {string} submissionText
 * @param {object} criterion - { name, description, weight }
 * @param {object} [claimsAnalysis] - Output from claim extractor (optional)
 */
export function buildCriterionPrompt(problemStatement, submissionText, criterion, claimsAnalysis) {
  let claimsSection = '';

  if (claimsAnalysis) {
    const claimsList = claimsAnalysis.claims
      .map((c) => {
        const verification = claimsAnalysis.verifiedClaims.find((v) => v.id === c.id);
        const status = verification ? verification.status : 'unknown';
        return `  [${c.id}] (${c.type}, ${status}) "${c.text}"`;
      })
      .join('\n');

    claimsSection = `\n## Pre-Analysis: Extracted Claims & Verification Status
The following claims were extracted from this submission and independently verified:
${claimsList}

Credibility summary: ${claimsAnalysis.summary.credible} credible, ${claimsAnalysis.summary.unsubstantiated} unsubstantiated, ${claimsAnalysis.summary.contradictory} contradictory, ${claimsAnalysis.summary.vague} vague

When scoring, reference relevant claim IDs (e.g., c1, c3) and factor in their verification status.\n`;
  }

  return `## Problem Statement
${problemStatement}

## Submission
${submissionText}
${claimsSection}
## Evaluate: ${criterion.name}
${criterion.description}

For supporting_evidence, include exact quotes from the submission text. Rate each quote's strength as "strong", "moderate", "weak", or "unsubstantiated".
For missing_evidence, list what should be present for this criterion but is NOT in the submission.
For claims_referenced, list the IDs of any pre-analyzed claims relevant to this criterion.

Respond ONLY with valid JSON matching the required schema.`;
}

// ---------------------------------------------------------------------------
// Reconciliation prompt (replaces the old summary prompt)
// Takes original scores + adversarial challenges → produces calibrated final
// ---------------------------------------------------------------------------

export const RECONCILIATION_SYSTEM_PROMPT = `You are a senior hackathon judge performing final calibration. You have:
1. The original per-criterion scores and justifications from the initial judge.
2. An adversarial review that challenged some of those scores.
3. The extracted claims analysis showing evidence quality.

Your job is to produce FINAL calibrated scores that account for both perspectives.

Rules:
- For each criterion, decide whether the original score or the challenger's argument is more convincing.
- If adjusting a score, explain WHY you sided with the challenger.
- If keeping the original score, briefly explain why the challenge was not convincing.
- Adjustments should be small (typically ±1, rarely ±2). Never adjust by more than 2 points.
- Write a final overall_feedback paragraph (60-80 words) and a one-phrase verdict.
- The key_gaps field should list the most important things missing from this submission.`;

export const RECONCILIATION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reconciled_scores: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          criterion: { type: 'string' },
          original_score: { type: 'integer' },
          adjusted_score: { type: 'integer' },
          adjustment_reason: { type: 'string' },
        },
        required: ['criterion', 'original_score', 'adjusted_score', 'adjustment_reason'],
      },
    },
    overall_feedback: { type: 'string' },
    verdict: { type: 'string' },
    key_gaps: {
      type: 'array',
      items: { type: 'string' },
    },
    evidence_summary: {
      type: 'object',
      properties: {
        total_claims: { type: 'integer' },
        credible: { type: 'integer' },
        unsubstantiated: { type: 'integer' },
        contradictory: { type: 'integer' },
      },
      required: ['total_claims', 'credible', 'unsubstantiated', 'contradictory'],
    },
  },
  required: ['reconciled_scores', 'overall_feedback', 'verdict', 'key_gaps', 'evidence_summary'],
};

/**
 * Build the reconciliation prompt that merges initial scores with adversarial challenges.
 */
export function buildReconciliationPrompt(problemStatement, submissionText, criteriaScores, challenges, claimsAnalysis) {
  const scoresText = criteriaScores
    .map((s) => {
      const evidenceText = s.supporting_evidence
        ? s.supporting_evidence.map((e) => `    - "${e.quote}" (${e.strength})`).join('\n')
        : '    (none)';
      const missingText = s.missing_evidence
        ? s.missing_evidence.map((m) => `    - ${m}`).join('\n')
        : '    (none)';
      return `### ${s.criterion}: ${s.score}/10
Justification: ${s.justification}
Supporting evidence:
${evidenceText}
Missing evidence:
${missingText}`;
    })
    .join('\n\n');

  const challengesText = challenges
    .map((c) => `- ${c.criterion}: original ${c.original_score}/10 → ${c.suggested_direction} (confidence: ${c.confidence})
  Challenge: "${c.challenge}"`)
    .join('\n');

  let claimsSummary = '';
  if (claimsAnalysis) {
    claimsSummary = `\n## Claims Analysis Summary
Total claims extracted: ${claimsAnalysis.totalClaims}
Credible: ${claimsAnalysis.summary.credible} | Unsubstantiated: ${claimsAnalysis.summary.unsubstantiated} | Contradictory: ${claimsAnalysis.summary.contradictory} | Vague: ${claimsAnalysis.summary.vague}\n`;
  }

  return `## Problem Statement
${problemStatement}

## Submission
${submissionText}
${claimsSummary}
## Initial Evaluation
${scoresText}

## Adversarial Challenges
${challengesText}

Reconcile the initial scores with the adversarial challenges. Produce calibrated final scores, an overall assessment, and identify key gaps.

Respond ONLY with valid JSON matching the required schema.`;
}

// Keep the old summary exports for backward compatibility (used in quick mode fallback if needed)
export const SUMMARY_SYSTEM_PROMPT = `You are writing a brief evaluation summary for a hackathon submission. You have the per-criterion scores below.

Rules:
- Write a single paragraph (60-80 words) assessing this submission.
- Cover what went well, what fell short, and your net assessment.
- Do NOT include recommendations or suggestions for improvement.
- Be direct and specific — reference actual content from the submission.
- The verdict should be a single short phrase (e.g., "Strong concept, weak execution").`;

export const SUMMARY_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    overall_feedback: { type: 'string' },
    verdict: { type: 'string' },
  },
  required: ['overall_feedback', 'verdict'],
};

export function buildSummaryPrompt(problemStatement, submissionText, scores, weightedScore) {
  const scoresJson = JSON.stringify(scores, null, 2);

  return `## Problem Statement
${problemStatement}

## Submission
${submissionText}

## Criterion Scores
${scoresJson}

## Weighted Final Score: ${weightedScore.toFixed(2)}/10

Write a concise evaluation summary. Respond ONLY with valid JSON matching the required schema.`;
}
