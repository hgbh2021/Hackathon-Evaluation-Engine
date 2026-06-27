import { callLLM } from '../llm-client.js';

// ---------------------------------------------------------------------------
// Adversarial Challenger — Finds flaws in initial evaluations
// Uses primary model (needs strong reasoning to find real weaknesses)
// ---------------------------------------------------------------------------

const HACKATHON_CHALLENGER_SYSTEM_PROMPT = `You are a skeptical, adversarial reviewer. Your ONLY job is to find flaws, oversights, and unjustified scores in a hackathon evaluation.

Rules:
- You are the Devil's Advocate. Assume the initial judge was too generous OR too harsh.
- For each criterion score, either challenge it with specific reasoning or explicitly uphold it.
- Challenges must cite specific evidence (or lack thereof) from the submission.
- You are NOT rewriting the evaluation — you are stress-testing it.
- A "challenge" doesn't mean the score is wrong — it means there's a credible argument for adjustment.
- suggested_direction must be "lower", "higher", or "uphold".
- Be calibrated: don't challenge everything. If a score is justified, say so.`;

const HACKATHON_CHALLENGER_SCHEMA = {
  type: 'object',
  properties: {
    challenges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          criterion: { type: 'string' },
          original_score: { type: 'integer' },
          challenge: { type: 'string' },
          suggested_direction: { type: 'string' },
          confidence: { type: 'string' },
        },
        required: ['criterion', 'original_score', 'challenge', 'suggested_direction', 'confidence'],
      },
    },
    meta: {
      type: 'object',
      properties: {
        challenged_count: { type: 'integer' },
        upheld_count: { type: 'integer' },
      },
      required: ['challenged_count', 'upheld_count'],
    },
  },
  required: ['challenges', 'meta'],
};

/**
 * Build the challenger prompt for hackathon evaluations.
 */
function buildHackathonChallengerPrompt(problemStatement, submissionText, criteriaScores, claimsAnalysis) {
  const scoresText = criteriaScores
    .map((s) => `- ${s.criterion}: ${s.score}/10 — "${s.justification}"`)
    .join('\n');

  let claimsSection = '';
  if (claimsAnalysis) {
    const claimsSummary = claimsAnalysis.verifiedClaims
      .map((c) => `  [${c.id}] ${c.status}: ${c.reason}`)
      .join('\n');
    claimsSection = `\n## Pre-Verified Claims Analysis
${claimsSummary}
Claims summary: ${claimsAnalysis.summary.credible} credible, ${claimsAnalysis.summary.unsubstantiated} unsubstantiated, ${claimsAnalysis.summary.contradictory} contradictory, ${claimsAnalysis.summary.vague} vague\n`;
  }

  return `## Problem Statement
${problemStatement}

## Submission
${submissionText}
${claimsSection}
## Initial Evaluation (to challenge)
${scoresText}

Challenge each score. For each criterion, either:
1. CHALLENGE: Explain why the score may be too high or too low, citing specific evidence.
2. UPHOLD: Explain why the score is justified.`;
}

// ---------------------------------------------------------------------------
// Startup Challenger
// ---------------------------------------------------------------------------

const STARTUP_CHALLENGER_SYSTEM_PROMPT = `You are a skeptical, adversarial reviewer. Your ONLY job is to find flaws, oversights, and unjustified assessments in a startup pitch evaluation.

Rules:
- You are the Devil's Advocate. Assume the initial analyst was too generous OR missed critical issues.
- For each framework assessment, either challenge it or explicitly uphold it.
- Challenges must cite specific evidence (or lack thereof) from the pitch.
- Focus on: overlooked risks, optimistic assumptions the analyst accepted uncritically, contradictions between frameworks.
- suggested_direction must be "lower", "higher", or "uphold".
- Be calibrated: not every assessment needs challenging.`;

const STARTUP_CHALLENGER_SCHEMA = {
  type: 'object',
  properties: {
    challenges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          framework: { type: 'string' },
          original_confidence: { type: 'integer' },
          challenge: { type: 'string' },
          suggested_direction: { type: 'string' },
          confidence: { type: 'string' },
        },
        required: ['framework', 'original_confidence', 'challenge', 'suggested_direction', 'confidence'],
      },
    },
    meta: {
      type: 'object',
      properties: {
        challenged_count: { type: 'integer' },
        upheld_count: { type: 'integer' },
      },
      required: ['challenged_count', 'upheld_count'],
    },
  },
  required: ['challenges', 'meta'],
};

/**
 * Build the challenger prompt for startup evaluations.
 */
function buildStartupChallengerPrompt(pitchText, frameworkResults, claimsAnalysis) {
  const frameworksText = frameworkResults
    .map((f) => `- ${f.framework}: confidence ${f.confidence_score}/10 — "${f.justification}"`)
    .join('\n');

  let claimsSection = '';
  if (claimsAnalysis) {
    const claimsSummary = claimsAnalysis.verifiedClaims
      .map((c) => `  [${c.id}] ${c.status}: ${c.reason}`)
      .join('\n');
    claimsSection = `\n## Pre-Verified Claims Analysis
${claimsSummary}
Claims summary: ${claimsAnalysis.summary.credible} credible, ${claimsAnalysis.summary.unsubstantiated} unsubstantiated, ${claimsAnalysis.summary.contradictory} contradictory, ${claimsAnalysis.summary.vague} vague\n`;
  }

  return `## Startup Pitch
${pitchText}
${claimsSection}
## Initial Framework Assessments (to challenge)
${frameworksText}

Challenge each framework assessment. For each, either:
1. CHALLENGE: Explain why the confidence score may be too high or too low.
2. UPHOLD: Explain why the assessment is justified.`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Run adversarial challenge on hackathon evaluation scores.
 *
 * @param {string} problemStatement
 * @param {string} submissionText
 * @param {Array} criteriaScores - Scored criteria from initial pass
 * @param {object} [claimsAnalysis] - Output from claim extractor (optional but expected)
 * @returns {Promise<{challenges: Array, meta: object, usage: object}>}
 */
export async function challengeHackathonScores(problemStatement, submissionText, criteriaScores, claimsAnalysis) {
  console.log(`  ⚔️  Running adversarial challenge on ${criteriaScores.length} criteria...`);

  const userPrompt = buildHackathonChallengerPrompt(
    problemStatement,
    submissionText,
    criteriaScores,
    claimsAnalysis
  );

  const { parsed, usage } = await callLLM({
    systemPrompt: HACKATHON_CHALLENGER_SYSTEM_PROMPT,
    userPrompt,
    responseSchema: HACKATHON_CHALLENGER_SCHEMA,
    temperature: 0.4, // Slightly higher for creative adversarial thinking
  });

  console.log(`  ✓ Challenge complete: ${parsed.meta.challenged_count} challenged, ${parsed.meta.upheld_count} upheld`);

  return {
    challenges: parsed.challenges,
    meta: parsed.meta,
    usage,
  };
}

/**
 * Run adversarial challenge on startup framework assessments.
 *
 * @param {string} pitchText
 * @param {Array} frameworkResults - Framework analysis results
 * @param {object} [claimsAnalysis] - Output from claim extractor
 * @returns {Promise<{challenges: Array, meta: object, usage: object}>}
 */
export async function challengeStartupAssessments(pitchText, frameworkResults, claimsAnalysis) {
  console.log(`  ⚔️  Running adversarial challenge on ${frameworkResults.length} frameworks...`);

  const userPrompt = buildStartupChallengerPrompt(pitchText, frameworkResults, claimsAnalysis);

  const { parsed, usage } = await callLLM({
    systemPrompt: STARTUP_CHALLENGER_SYSTEM_PROMPT,
    userPrompt,
    responseSchema: STARTUP_CHALLENGER_SCHEMA,
    temperature: 0.4,
  });

  console.log(`  ✓ Challenge complete: ${parsed.meta.challenged_count} challenged, ${parsed.meta.upheld_count} upheld`);

  return {
    challenges: parsed.challenges,
    meta: parsed.meta,
    usage,
  };
}
