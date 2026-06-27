import { callLLM } from '../llm-client.js';
import {
  STARTUP_SYSTEM_PROMPT,
  VERDICT_SYSTEM_PROMPT,
  VERDICT_RESPONSE_SCHEMA,
  FRAMEWORKS,
  buildVerdictPrompt,
} from './prompts.js';
import { analyzeClaimsFromText } from '../shared/claim-extractor.js';
import { challengeStartupAssessments } from '../shared/challenger.js';

/**
 * Analyze a startup pitch through the deep evaluation pipeline.
 *
 * Pipeline:
 *   1. [flash-lite] Extract & verify claims from pitch
 *   2. [flash × 5]  Framework analysis (with claims context + evidence extraction)
 *   3. [flash]      Adversarial challenge on all framework assessments
 *   4. [flash]      Reconciliation + verdict synthesis
 *
 * @param {object} input
 * @param {string} input.pitchText
 * @param {string} [input.pitchId]
 * @returns {Promise<object>} Complete analysis result
 */
export async function analyzePitch({ pitchText, pitchId }) {
  const startTime = Date.now();

  // ─── Phase 1: Claim Extraction & Verification (flash-lite) ───
  console.log(`  📋 Phase 1: Claim decomposition...`);
  const claimsAnalysis = await analyzeClaimsFromText(pitchText, 'pitch');

  // ─── Phase 2: Framework Analysis with Evidence (flash, parallel) ───
  console.log(`  📊 Phase 2: Analyzing through ${FRAMEWORKS.length} frameworks in parallel with evidence extraction...`);
  const frameworkResults = await Promise.all(
    FRAMEWORKS.map(async (fw) => {
      const userPrompt = fw.buildPrompt(pitchText, claimsAnalysis);

      const { parsed, usage } = await callLLM({
        systemPrompt: STARTUP_SYSTEM_PROMPT,
        userPrompt,
        responseSchema: fw.responseSchema,
        temperature: 0.3,
      });

      return {
        ...parsed,
        framework: fw.name,
        tokens: usage.totalTokens,
      };
    })
  );

  // ─── Phase 3: Adversarial Challenge (flash) ───
  console.log(`  ⚔️  Phase 3: Adversarial review...`);
  const challengeResult = await challengeStartupAssessments(
    pitchText,
    frameworkResults,
    claimsAnalysis
  );

  // ─── Phase 4: Reconciliation + Verdict (flash) ───
  console.log(`  ⚖️  Phase 4: Reconciliation + verdict synthesis...`);
  const verdictPrompt = buildVerdictPrompt(
    pitchText,
    frameworkResults,
    challengeResult.challenges,
    claimsAnalysis
  );

  const { parsed: verdict, usage: verdictUsage } = await callLLM({
    systemPrompt: VERDICT_SYSTEM_PROMPT,
    userPrompt: verdictPrompt,
    responseSchema: VERDICT_RESPONSE_SCHEMA,
    temperature: 0.4,
  });

  // ─── Assemble final result ───
  const totalTokens =
    (claimsAnalysis.usage?.totalTokens || 0) +
    frameworkResults.reduce((sum, r) => sum + (r.tokens || 0), 0) +
    (challengeResult.usage?.totalTokens || 0) +
    (verdictUsage.totalTokens || 0);

  // Apply reconciled confidence scores to frameworks
  const cleanFrameworks = frameworkResults.map(({ tokens, ...rest }) => {
    const reconciled = verdict.reconciled_frameworks?.find(
      (r) => r.framework === rest.framework
    );

    return {
      ...rest,
      original_confidence: rest.confidence_score,
      adjusted_confidence: reconciled
        ? Math.max(1, Math.min(10, reconciled.adjusted_confidence))
        : rest.confidence_score,
      was_adjusted: reconciled
        ? reconciled.adjusted_confidence !== rest.confidence_score
        : false,
      adjustment_reason: reconciled?.adjustment_reason || 'No adjustment',
    };
  });

  const adjustedCount = cleanFrameworks.filter((f) => f.was_adjusted).length;
  console.log(`  ✅ Analysis complete. ${adjustedCount}/${FRAMEWORKS.length} framework scores adjusted by adversarial review.`);

  const result = {
    pitchId: pitchId || `pitch_${Date.now()}`,
    timestamp: new Date().toISOString(),
    frameworks: cleanFrameworks,
    verdict: {
      overall_confidence: verdict.overall_confidence,
      investibility: verdict.investibility,
      one_liner: verdict.one_liner,
      executive_summary: verdict.executive_summary,
      proceed_if: verdict.proceed_if,
      walk_away_if: verdict.walk_away_if,
    },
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
      keyGaps: verdict.key_gaps,
      evidenceSummary: verdict.evidence_summary,
    },
    evaluationTime: Date.now() - startTime,
    tokenUsage: totalTokens,
  };

  return result;
}
