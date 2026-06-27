import { callLLM } from '../llm-client.js';
import {
  HACKATHON_SYSTEM_PROMPT,
  CRITERION_RESPONSE_SCHEMA,
  RECONCILIATION_SYSTEM_PROMPT,
  RECONCILIATION_RESPONSE_SCHEMA,
  buildCriterionPrompt,
  buildReconciliationPrompt,
} from './prompts.js';
import { calculateWeightedScore } from './scorer.js';
import { analyzeClaimsFromText } from '../shared/claim-extractor.js';
import { challengeHackathonScores } from '../shared/challenger.js';

/**
 * Evaluate a single hackathon submission through the deep evaluation pipeline.
 *
 * Pipeline:
 *   1. [flash-lite] Extract & verify claims from submission
 *   2. [flash × N]  Score each criterion (with claims context + evidence extraction)
 *   3. [flash]      Adversarial challenge on all scores
 *   4. [flash]      Reconciliation — calibrated final scores + summary
 *
 * @param {object} input
 * @param {string} input.problemStatement
 * @param {string} input.submissionText
 * @param {string} input.submissionId
 * @param {Array<{name: string, description: string, weight: number}>} input.criteria
 * @returns {Promise<object>} Complete evaluation result
 */
export async function evaluateSubmission({ problemStatement, submissionText, submissionId, criteria }) {
  const startTime = Date.now();

  // ─── Phase 1: Claim Extraction & Verification (flash-lite) ───
  console.log(`  📋 Phase 1: Claim decomposition...`);
  const claimsAnalysis = await analyzeClaimsFromText(submissionText, 'submission');

  // ─── Phase 2: Criteria Scoring with Evidence (flash, parallel) ───
  console.log(`  📊 Phase 2: Scoring ${criteria.length} criteria in parallel with evidence extraction...`);
  const criteriaScores = await Promise.all(
    criteria.map(async (criterion) => {
      const userPrompt = buildCriterionPrompt(problemStatement, submissionText, criterion, claimsAnalysis);

      const { parsed, usage } = await callLLM({
        systemPrompt: HACKATHON_SYSTEM_PROMPT,
        userPrompt,
        responseSchema: CRITERION_RESPONSE_SCHEMA,
      });

      return {
        criterion: criterion.name,
        score: Math.max(1, Math.min(10, parsed.score)), // Clamp to 1-10
        weight: criterion.weight,
        justification: parsed.justification,
        supporting_evidence: parsed.supporting_evidence || [],
        missing_evidence: parsed.missing_evidence || [],
        claims_referenced: parsed.claims_referenced || [],
        tokens: usage.totalTokens,
      };
    })
  );

  // ─── Phase 3: Adversarial Challenge (flash) ───
  console.log(`  ⚔️  Phase 3: Adversarial review...`);
  const challengeResult = await challengeHackathonScores(
    problemStatement,
    submissionText,
    criteriaScores,
    claimsAnalysis
  );

  // ─── Phase 4: Reconciliation (flash) ───
  console.log(`  ⚖️  Phase 4: Score reconciliation...`);
  const reconciliationPrompt = buildReconciliationPrompt(
    problemStatement,
    submissionText,
    criteriaScores,
    challengeResult.challenges,
    claimsAnalysis
  );

  const { parsed: reconciliation, usage: reconciliationUsage } = await callLLM({
    systemPrompt: RECONCILIATION_SYSTEM_PROMPT,
    userPrompt: reconciliationPrompt,
    responseSchema: RECONCILIATION_RESPONSE_SCHEMA,
  });

  // ─── Assemble final result ───
  // Apply reconciled scores
  const finalCriteriaScores = criteriaScores.map((original) => {
    const reconciled = reconciliation.reconciled_scores.find(
      (r) => r.criterion === original.criterion
    );

    const adjustedScore = reconciled
      ? Math.max(1, Math.min(10, reconciled.adjusted_score))
      : original.score;

    return {
      criterion: original.criterion,
      score: adjustedScore,
      original_score: original.score,
      weight: original.weight,
      justification: original.justification,
      adjustment_reason: reconciled?.adjustment_reason || 'No adjustment',
      was_adjusted: adjustedScore !== original.score,
      supporting_evidence: original.supporting_evidence,
      missing_evidence: original.missing_evidence,
      claims_referenced: original.claims_referenced,
    };
  });

  const weightedScore = calculateWeightedScore(finalCriteriaScores);

  // Calculate total tokens
  const totalTokens =
    (claimsAnalysis.usage?.totalTokens || 0) +
    criteriaScores.reduce((sum, s) => sum + (s.tokens || 0), 0) +
    (challengeResult.usage?.totalTokens || 0) +
    (reconciliationUsage?.totalTokens || 0);

  const adjustedCount = finalCriteriaScores.filter((s) => s.was_adjusted).length;
  console.log(`  ✅ Evaluation complete. ${adjustedCount}/${criteria.length} scores adjusted by adversarial review.`);

  const result = {
    submissionId,
    timestamp: new Date().toISOString(),
    criteriaScores: finalCriteriaScores,
    weightedScore,
    overallFeedback: reconciliation.overall_feedback,
    verdict: reconciliation.verdict,
    // Deep analysis artifacts
    deepAnalysis: {
      claims: {
        extracted: claimsAnalysis.claims,
        verified: claimsAnalysis.verifiedClaims,
        summary: claimsAnalysis.summary,
        totalClaims: claimsAnalysis.totalClaims,
      },
      challenges: challengeResult.challenges,
      challengeMeta: challengeResult.meta,
      keyGaps: reconciliation.key_gaps,
      evidenceSummary: reconciliation.evidence_summary,
    },
    evaluationTime: Date.now() - startTime,
    tokenUsage: totalTokens,
  };

  return result;
}
