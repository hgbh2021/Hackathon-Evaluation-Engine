/**
 * Startup pitch evaluation prompt templates and JSON schemas.
 *
 * Each framework gets its own isolated LLM call, then adversarial challenge,
 * then reconciliation + verdict synthesis.
 * Enhanced with claim referencing and evidence extraction.
 */

// System prompt shared across all startup framework evaluations
export const STARTUP_SYSTEM_PROMPT = `You are an experienced startup analyst evaluating a pitch through a specific analytical framework. You are objective and evidence-based.

Rules:
- Evaluate ONLY through the lens of the specified framework.
- Base analysis SOLELY on what the pitch states. Do not fill in gaps with optimistic assumptions.
- Where the pitch is vague, explicitly flag it as a gap.
- Write explanatory analysis — the reader should understand your reasoning, not just see a number. Each component assessment should be a substantive paragraph (3-5 sentences).
- Be calibrated: most early-stage pitches have significant gaps. 7+ means the pitch provides strong, specific evidence.
- You MUST include evidence_cited: exact quotes from the pitch that support your analysis.
- You MUST include claims_referenced: IDs of pre-analyzed claims relevant to this framework.
- If a pre-analysis of claims is provided, factor their verification status into your confidence score.

Confidence Scale (1-10):
  1-2  → Pitch provides almost no relevant information
  3-4  → Major gaps, critical questions unanswered
  5-6  → Partially addressed, some substance but significant unknowns
  7-8  → Well-addressed, clear thinking with minor gaps
  9-10 → Thorough, would satisfy a diligent investor`;

// ---------------------------------------------------------------------------
// Helper to inject claims context into framework prompts
// ---------------------------------------------------------------------------

function buildClaimsSection(claimsAnalysis) {
  if (!claimsAnalysis) return '';

  const claimsList = claimsAnalysis.claims
    .map((c) => {
      const verification = claimsAnalysis.verifiedClaims.find((v) => v.id === c.id);
      const status = verification ? verification.status : 'unknown';
      return `  [${c.id}] (${c.type}, ${status}) "${c.text}"`;
    })
    .join('\n');

  return `\n## Pre-Analysis: Extracted Claims & Verification Status
The following claims were extracted from this pitch and independently verified:
${claimsList}

Credibility summary: ${claimsAnalysis.summary.credible} credible, ${claimsAnalysis.summary.unsubstantiated} unsubstantiated, ${claimsAnalysis.summary.contradictory} contradictory, ${claimsAnalysis.summary.vague} vague

Factor claim verification status into your confidence score. Reference relevant claim IDs.\n`;
}

// ---------------------------------------------------------------------------
// Evidence arrays added to each framework schema
// ---------------------------------------------------------------------------

const EVIDENCE_FIELDS = {
  evidence_cited: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        quote: { type: 'string' },
        relevance: { type: 'string' },
      },
      required: ['quote', 'relevance'],
    },
  },
  claims_referenced: {
    type: 'array',
    items: { type: 'string' },
  },
};

// --- RICE Framework ---

export const RICE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    framework: { type: 'string' },
    components: {
      type: 'object',
      properties: {
        reach: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            reasoning: { type: 'string' },
          },
          required: ['score', 'reasoning'],
        },
        impact: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            reasoning: { type: 'string' },
          },
          required: ['score', 'reasoning'],
        },
        confidence: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            reasoning: { type: 'string' },
          },
          required: ['score', 'reasoning'],
        },
        effort: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            reasoning: { type: 'string' },
          },
          required: ['score', 'reasoning'],
        },
      },
      required: ['reach', 'impact', 'confidence', 'effort'],
    },
    rice_score: { type: 'number' },
    confidence_score: { type: 'integer' },
    justification: { type: 'string' },
    ...EVIDENCE_FIELDS,
  },
  required: ['framework', 'components', 'rice_score', 'confidence_score', 'justification', 'evidence_cited', 'claims_referenced'],
};

export function buildRICEPrompt(pitchText, claimsAnalysis) {
  return `## Startup Pitch
${pitchText}
${buildClaimsSection(claimsAnalysis)}
## Analyze: RICE Score (Reach × Impact × Confidence / Effort)

Evaluate each RICE component based on claims in the pitch:

- **Reach**: How many people/businesses would this affect? Is the target audience clearly defined and sized? (1-10)
- **Impact**: How significant is the change for each user? Is it a painkiller or a vitamin? (1-10)
- **Confidence**: How much evidence supports the founder's claims? Customer interviews, data, prototypes, or just assumptions? (1-10)
- **Effort**: How much would it take to build an MVP? Does the pitch show awareness of complexity? (1-10, where 10 = very low effort)

Include evidence_cited with exact quotes and claims_referenced with relevant claim IDs.
Respond ONLY with valid JSON matching the required schema.`;
}

// --- Market Viability ---

export const MARKET_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    framework: { type: 'string' },
    components: {
      type: 'object',
      properties: {
        tam: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            plausibility: { type: 'string' },
          },
          required: ['assessment', 'plausibility'],
        },
        sam: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            plausibility: { type: 'string' },
          },
          required: ['assessment', 'plausibility'],
        },
        som: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            plausibility: { type: 'string' },
          },
          required: ['assessment', 'plausibility'],
        },
        market_trend: { type: 'string' },
      },
      required: ['tam', 'sam', 'som', 'market_trend'],
    },
    confidence_score: { type: 'integer' },
    justification: { type: 'string' },
    ...EVIDENCE_FIELDS,
  },
  required: ['framework', 'components', 'confidence_score', 'justification', 'evidence_cited', 'claims_referenced'],
};

export function buildMarketPrompt(pitchText, claimsAnalysis) {
  return `## Startup Pitch
${pitchText}
${buildClaimsSection(claimsAnalysis)}
## Analyze: Market Viability (TAM / SAM / SOM)

Assess the market opportunity based on the pitch:

- **TAM** (Total Addressable Market): What is the broadest market this could serve? Does the pitch identify it? Is the sizing plausible?
- **SAM** (Serviceable Addressable Market): What realistic segment can they actually target? Is it well-defined?
- **SOM** (Serviceable Obtainable Market): What can they capture in 1-2 years? Is this grounded in reality?
- **Market Trends**: Is this a growing, stable, or declining market?
- **Gaps**: What market data is missing from the pitch?

Include evidence_cited with exact quotes and claims_referenced with relevant claim IDs.
Respond ONLY with valid JSON matching the required schema.`;
}

// --- Competitive Moat ---

export const MOAT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    framework: { type: 'string' },
    components: {
      type: 'object',
      properties: {
        barriers_to_entry: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            strength: { type: 'string' },
          },
          required: ['assessment', 'strength'],
        },
        existing_alternatives: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            threat_level: { type: 'string' },
          },
          required: ['assessment', 'threat_level'],
        },
        substitute_risk: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            threat_level: { type: 'string' },
          },
          required: ['assessment', 'threat_level'],
        },
        buyer_power: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            level: { type: 'string' },
          },
          required: ['assessment', 'level'],
        },
      },
      required: ['barriers_to_entry', 'existing_alternatives', 'substitute_risk', 'buyer_power'],
    },
    confidence_score: { type: 'integer' },
    justification: { type: 'string' },
    ...EVIDENCE_FIELDS,
  },
  required: ['framework', 'components', 'confidence_score', 'justification', 'evidence_cited', 'claims_referenced'],
};

export function buildMoatPrompt(pitchText, claimsAnalysis) {
  return `## Startup Pitch
${pitchText}
${buildClaimsSection(claimsAnalysis)}
## Analyze: Competitive Moat (Simplified Porter's Five Forces)

Assess how defensible this idea is:

- **Barriers to Entry**: What stops a well-funded competitor from building this in 6 months? (IP, data, network effects, regulation?)
- **Existing Alternatives**: What do customers currently use to solve this problem? Why would they switch?
- **Substitute Risk**: Could a different type of solution make this irrelevant? (e.g., AI replacing a manual tool)
- **Buyer Power**: Are customers price-sensitive? Do they have many options? Can they negotiate?
- **Overall Defensibility**: How strong is the moat?

Include evidence_cited with exact quotes and claims_referenced with relevant claim IDs.
Respond ONLY with valid JSON matching the required schema.`;
}

// --- Business Model Coherence ---

export const BUSINESS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    framework: { type: 'string' },
    components: {
      type: 'object',
      properties: {
        revenue_model: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            clarity: { type: 'string' },
          },
          required: ['assessment', 'clarity'],
        },
        customer_segments: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            clarity: { type: 'string' },
          },
          required: ['assessment', 'clarity'],
        },
        cost_awareness: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            clarity: { type: 'string' },
          },
          required: ['assessment', 'clarity'],
        },
        unit_economics: {
          type: 'object',
          properties: {
            assessment: { type: 'string' },
            viability: { type: 'string' },
          },
          required: ['assessment', 'viability'],
        },
      },
      required: ['revenue_model', 'customer_segments', 'cost_awareness', 'unit_economics'],
    },
    confidence_score: { type: 'integer' },
    justification: { type: 'string' },
    ...EVIDENCE_FIELDS,
  },
  required: ['framework', 'components', 'confidence_score', 'justification', 'evidence_cited', 'claims_referenced'],
};

export function buildBusinessPrompt(pitchText, claimsAnalysis) {
  return `## Startup Pitch
${pitchText}
${buildClaimsSection(claimsAnalysis)}
## Analyze: Business Model Coherence

Assess whether the money side of this idea makes sense:

- **Revenue Model**: How does this make money? Is it clear and specific? (subscription, transaction, ads, licensing, etc.)
- **Customer Segments**: Who pays? Are they clearly identified? B2B vs B2C? Enterprise vs SMB?
- **Cost Structure**: Does the pitch show awareness of major costs? (infrastructure, talent, customer acquisition, etc.)
- **Unit Economics**: Even roughly — does revenue per customer likely exceed cost to acquire and serve them?
- **Gaps**: What's missing or hand-waved?

Include evidence_cited with exact quotes and claims_referenced with relevant claim IDs.
Respond ONLY with valid JSON matching the required schema.`;
}

// --- Risk Assessment ---

export const RISK_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    framework: { type: 'string' },
    risks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          description: { type: 'string' },
          likelihood: { type: 'string' },
          severity: { type: 'string' },
          acknowledged_in_pitch: { type: 'boolean' },
        },
        required: ['category', 'description', 'likelihood', 'severity', 'acknowledged_in_pitch'],
      },
    },
    top_risk: { type: 'string' },
    confidence_score: { type: 'integer' },
    justification: { type: 'string' },
    ...EVIDENCE_FIELDS,
  },
  required: ['framework', 'risks', 'top_risk', 'confidence_score', 'justification', 'evidence_cited', 'claims_referenced'],
};

export function buildRiskPrompt(pitchText, claimsAnalysis) {
  return `## Startup Pitch
${pitchText}
${buildClaimsSection(claimsAnalysis)}
## Analyze: Risk Assessment

Identify the top risks that could kill this idea. Categorize each:

- **Technical Risk**: Can the product actually be built as described?
- **Market Risk**: Will anyone actually pay for this?
- **Execution Risk**: Can this team/approach pull it off?
- **Regulatory Risk**: Are there legal/compliance landmines?
- **Financial Risk**: Does this need more capital than it can attract?

For each identified risk, assess:
- Likelihood (high/medium/low)
- Severity if it happens (high/medium/low)
- Whether the pitch acknowledges and addresses it

Include evidence_cited with exact quotes and claims_referenced with relevant claim IDs.
Respond ONLY with valid JSON matching the required schema.`;
}

// --- Verdict Synthesis (now includes reconciliation) ---

export const VERDICT_SYSTEM_PROMPT = `You are writing the final investment verdict for a startup pitch. You have:
1. Five framework analyses from the initial assessment.
2. An adversarial review that challenged some of those assessments.
3. A claims analysis showing the evidence quality of the pitch.

Your job is to produce a FINAL, calibrated verdict that accounts for both the initial analysis and the adversarial challenges.

Rules:
- For each framework, produce an adjusted confidence score that accounts for the challenge.
- Adjustments should be small (typically ±1, rarely ±2).
- Include your own synthesis beyond just summarizing the frameworks.
- Where frameworks conflict, explain which signal you weight more and why.
- The key_gaps field should list the most important things missing from this pitch.`;

export const VERDICT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reconciled_frameworks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          framework: { type: 'string' },
          original_confidence: { type: 'integer' },
          adjusted_confidence: { type: 'integer' },
          adjustment_reason: { type: 'string' },
        },
        required: ['framework', 'original_confidence', 'adjusted_confidence', 'adjustment_reason'],
      },
    },
    overall_confidence: { type: 'number' },
    investibility: { type: 'string' },
    one_liner: { type: 'string' },
    executive_summary: { type: 'string' },
    proceed_if: { type: 'string' },
    walk_away_if: { type: 'string' },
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
  required: ['reconciled_frameworks', 'overall_confidence', 'investibility', 'one_liner', 'executive_summary', 'proceed_if', 'walk_away_if', 'key_gaps', 'evidence_summary'],
};

export function buildVerdictPrompt(pitchText, frameworkResults, challenges, claimsAnalysis) {
  const frameworksText = frameworkResults
    .map((f) => {
      const evidenceText = f.evidence_cited
        ? f.evidence_cited.map((e) => `    - "${e.quote}" (${e.relevance})`).join('\n')
        : '    (none)';
      return `### ${f.framework}: confidence ${f.confidence_score}/10
${f.justification}
Evidence cited:
${evidenceText}`;
    })
    .join('\n\n');

  const challengesText = challenges
    .map((c) => `- ${c.framework}: original ${c.original_confidence}/10 → ${c.suggested_direction} (confidence: ${c.confidence})
  Challenge: "${c.challenge}"`)
    .join('\n');

  let claimsSummary = '';
  if (claimsAnalysis) {
    claimsSummary = `\n## Claims Analysis Summary
Total claims extracted: ${claimsAnalysis.totalClaims}
Credible: ${claimsAnalysis.summary.credible} | Unsubstantiated: ${claimsAnalysis.summary.unsubstantiated} | Contradictory: ${claimsAnalysis.summary.contradictory} | Vague: ${claimsAnalysis.summary.vague}\n`;
  }

  return `## Pitch
${pitchText}
${claimsSummary}
## Framework Analyses
${frameworksText}

## Adversarial Challenges
${challengesText}

Reconcile the framework assessments with the adversarial challenges. Produce calibrated final confidence scores, an investment verdict, and identify key gaps.

Respond ONLY with valid JSON matching the required schema.`;
}

// All frameworks in order (buildPrompt now accepts claimsAnalysis)
export const FRAMEWORKS = [
  {
    name: 'RICE',
    buildPrompt: buildRICEPrompt,
    responseSchema: RICE_RESPONSE_SCHEMA,
  },
  {
    name: 'Market Viability',
    buildPrompt: buildMarketPrompt,
    responseSchema: MARKET_RESPONSE_SCHEMA,
  },
  {
    name: 'Competitive Moat',
    buildPrompt: buildMoatPrompt,
    responseSchema: MOAT_RESPONSE_SCHEMA,
  },
  {
    name: 'Business Model Coherence',
    buildPrompt: buildBusinessPrompt,
    responseSchema: BUSINESS_RESPONSE_SCHEMA,
  },
  {
    name: 'Risk Assessment',
    buildPrompt: buildRiskPrompt,
    responseSchema: RISK_RESPONSE_SCHEMA,
  },
];
