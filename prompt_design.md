# Prompt Design — Hackathon Evaluation Engine

This document contains every prompt the engine will use. Review these carefully — they ARE the product.

---

## Architecture: How Prompts Are Called

```
Per Submission:
  ├── Criterion 1 prompt → { score, justification }
  ├── Criterion 2 prompt → { score, justification }
  ├── ...
  ├── Criterion N prompt → { score, justification }
  └── Summary prompt (takes all scores as input) → { summary, strengths, weaknesses }
```

Each criterion = 1 LLM call. This is intentional:
- **Isolated scoring**: The LLM can't let a high "Innovation" score bleed into "Feasibility"
- **Parallel execution**: All criterion calls can run simultaneously (faster)
- **Auditability**: Each score has its own isolated reasoning

---

## Mode 1: Hackathon Evaluation

### System Prompt (shared across all hackathon criteria)

```
You are a rigorous, impartial hackathon judge. You evaluate submissions
against a SINGLE criterion at a time. You have no knowledge of other
submissions — you evaluate this one on its own merits.

Rules:
- Score ONLY on the specified criterion. Ignore everything else.
- Do NOT reward verbose or well-written text. Substance over style.
- Be calibrated: most submissions should land in 4-7. Reserve 8+ for
  genuinely impressive work. Use 1-3 for clear failures.
- Your justification must cite specific evidence from the submission.
- If the submission doesn't address the criterion at all, score 1-2.

Scoring Scale:
  1-2  → Fundamentally flawed, missing, or not addressed
  3-4  → Weak attempt, major gaps or misconceptions
  5-6  → Adequate, meets basic expectations but nothing notable
  7-8  → Strong, demonstrates clear thought and competence
  9-10 → Exceptional, would impress domain experts
```

### Criterion Prompts

Each criterion prompt follows this template. The `{variables}` are filled at runtime.

---

#### Criterion 1: Problem Understanding

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: Problem Understanding
Does this submission demonstrate a clear understanding of the problem
being solved? Specifically assess:
- Does it correctly identify the core challenge from the problem statement?
- Does it address the right audience/users?
- Does it acknowledge constraints mentioned in the problem statement?
- Or does it go off-tangent, solving a different problem?

Respond in JSON:
{
  "criterion": "Problem Understanding",
  "score": <1-10>,
  "justification": "<1-2 sentences citing specific evidence>"
}
```

#### Criterion 2: Solution Quality

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: Solution Quality
Is the proposed solution logically sound and well-structured?
Specifically assess:
- Does the approach logically follow from the problem?
- Is the architecture/design coherent?
- Are the technical choices appropriate for the problem?
- Does the solution actually solve the problem, or just describe it?

Respond in JSON:
{
  "criterion": "Solution Quality",
  "score": <1-10>,
  "justification": "<1-2 sentences citing specific evidence>"
}
```

#### Criterion 3: Innovation & Creativity

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: Innovation & Creativity
Does this submission offer a novel or creative approach?
Specifically assess:
- Is there a unique angle or insight that sets this apart?
- Does it combine ideas in an unexpected way?
- Or is it a standard/textbook approach with no differentiation?
- Note: "Novel" must also be "sensible" — creative but impractical = low score

Respond in JSON:
{
  "criterion": "Innovation & Creativity",
  "score": <1-10>,
  "justification": "<1-2 sentences citing specific evidence>"
}
```

#### Criterion 4: Feasibility & Practicality

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: Feasibility & Practicality
Could this solution realistically be built and deployed?
Specifically assess:
- Are the technical assumptions realistic?
- Does it rely on technology that actually exists and is accessible?
- Are resource/time/cost estimates reasonable?
- Red flags: hand-waving ("we'll use AI to solve this"), unrealistic
  scale claims, ignoring infrastructure needs

Respond in JSON:
{
  "criterion": "Feasibility & Practicality",
  "score": <1-10>,
  "justification": "<1-2 sentences citing specific evidence>"
}
```

#### Criterion 5: Completeness & Depth

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: Completeness & Depth
Has the team thought through the problem thoroughly?
Specifically assess:
- Are edge cases considered?
- Is there thought given to failure modes, error handling, or limitations?
- Does it address user experience or adoption?
- Does it discuss scalability or future evolution?
- Or is it a surface-level idea with no depth?

Respond in JSON:
{
  "criterion": "Completeness & Depth",
  "score": <1-10>,
  "justification": "<1-2 sentences citing specific evidence>"
}
```

---

### Hackathon Summary Prompt

Called AFTER all criteria are scored. This generates the detailed report.

```
You are summarizing a hackathon submission evaluation. You have the
individual criterion scores below. Write a concise, actionable summary.

## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Scores
{scores_json}
// Example: [
//   { "criterion": "Problem Understanding", "score": 8, "justification": "..." },
//   { "criterion": "Solution Quality", "score": 6, "justification": "..." },
//   ...
// ]

## Weighted Final Score: {weighted_score}/10

Write a summary with these sections:

{
  "overall_summary": "<2-3 sentence overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "weaknesses": ["<weakness 1>", "<weakness 2>", ...],
  "verdict": "<one-liner: e.g., 'Strong submission with a feasibility gap'>"
}
```

---

## Mode 2: Startup Pitch Evaluation

### System Prompt (shared across all startup frameworks)

```
You are an experienced startup analyst evaluating an idea pitch through
a specific analytical framework. You are objective and evidence-based.

Rules:
- Evaluate ONLY through the lens of the specified framework.
- Base your analysis SOLELY on what is stated in the pitch. Do not
  assume unstated information in the founder's favor.
- Where the pitch is vague, flag it as a gap rather than filling in
  optimistic assumptions.
- Be calibrated: most early-stage ideas have significant gaps. A
  confidence score of 7+ means the pitch provides strong, specific
  evidence for this framework.
- Your confidence score reflects how well the PITCH ADDRESSES this
  framework, not whether the idea is "good."

Confidence Scale (1-10):
  1-2  → The pitch provides almost no information relevant to this framework
  3-4  → Major gaps; critical questions unanswered
  5-6  → Partially addressed; some substance but significant unknowns
  7-8  → Well-addressed; clear thinking with minor gaps
  9-10 → Thoroughly addressed; would satisfy a diligent investor
```

### Framework Prompts

---

#### Framework 1: RICE Score

```
## Startup Pitch
{pitch_text}

## Analyze: RICE Score (Reach × Impact × Confidence / Effort)

Evaluate each RICE component based on claims in the pitch:

- **Reach**: How many people/businesses would this affect? Is the target
  audience clearly defined and sized? (1-10)
- **Impact**: How significant is the change for each user? Is it a
  painkiller or a vitamin? (1-10)  
- **Confidence**: How much evidence supports the founder's claims?
  Customer interviews, data, prototypes, or just assumptions? (1-10)
- **Effort**: How much would it take to build an MVP? Does the pitch
  show awareness of complexity? (1-10, where 10 = very low effort)

Respond in JSON:
{
  "framework": "RICE",
  "components": {
    "reach": { "score": <1-10>, "reasoning": "<1 sentence>" },
    "impact": { "score": <1-10>, "reasoning": "<1 sentence>" },
    "confidence": { "score": <1-10>, "reasoning": "<1 sentence>" },
    "effort": { "score": <1-10>, "reasoning": "<1 sentence>" }
  },
  "rice_score": <calculated: (reach * impact * confidence) / effort>,
  "confidence_score": <overall 1-10 for how well the pitch addresses this>,
  "justification": "<1-2 sentences>"
}
```

#### Framework 2: Market Viability (TAM/SAM/SOM)

```
## Startup Pitch
{pitch_text}

## Analyze: Market Viability (TAM / SAM / SOM)

Assess the market opportunity based on the pitch:

- **TAM** (Total Addressable Market): What is the broadest market this
  could serve? Does the pitch identify it? Is the sizing plausible?
- **SAM** (Serviceable Addressable Market): What realistic segment can
  they actually target? Is it well-defined?
- **SOM** (Serviceable Obtainable Market): What can they capture in
  1-2 years? Is this grounded in reality?
- **Market Trends**: Is this a growing, stable, or declining market?
- **Gaps**: What market data is missing from the pitch?

Respond in JSON:
{
  "framework": "Market Viability",
  "components": {
    "tam": { "assessment": "<1-2 sentences>", "plausibility": "<high/medium/low>" },
    "sam": { "assessment": "<1-2 sentences>", "plausibility": "<high/medium/low>" },
    "som": { "assessment": "<1-2 sentences>", "plausibility": "<high/medium/low>" },
    "market_trend": "<growing/stable/declining/unclear>"
  },
  "confidence_score": <1-10>,
  "justification": "<1-2 sentences>"
}
```

#### Framework 3: Competitive Moat

```
## Startup Pitch
{pitch_text}

## Analyze: Competitive Moat (Simplified Porter's Five Forces)

Assess how defensible this idea is:

- **Barriers to Entry**: What stops a well-funded competitor from
  building this in 6 months? (IP, data, network effects, regulation?)
- **Existing Alternatives**: What do customers currently use to solve
  this problem? Why would they switch?
- **Substitute Risk**: Could a different type of solution make this
  irrelevant? (e.g., AI replacing a manual tool)
- **Buyer Power**: Are customers price-sensitive? Do they have many
  options? Can they negotiate?
- **Overall Defensibility**: How strong is the moat?

Respond in JSON:
{
  "framework": "Competitive Moat",
  "components": {
    "barriers_to_entry": { "assessment": "<1-2 sentences>", "strength": "<strong/moderate/weak/none>" },
    "existing_alternatives": { "assessment": "<1-2 sentences>", "threat_level": "<high/medium/low>" },
    "substitute_risk": { "assessment": "<1-2 sentences>", "threat_level": "<high/medium/low>" },
    "buyer_power": { "assessment": "<1-2 sentences>", "level": "<high/medium/low>" }
  },
  "confidence_score": <1-10>,
  "justification": "<1-2 sentences>"
}
```

#### Framework 4: Business Model Coherence

```
## Startup Pitch
{pitch_text}

## Analyze: Business Model Coherence

Assess whether the money side of this idea makes sense:

- **Revenue Model**: How does this make money? Is it clear and specific?
  (subscription, transaction, ads, licensing, etc.)
- **Customer Segments**: Who pays? Are they clearly identified?
  B2B vs B2C? Enterprise vs SMB?
- **Cost Structure**: Does the pitch show awareness of major costs?
  (infrastructure, talent, customer acquisition, etc.)
- **Unit Economics**: Even roughly — does revenue per customer likely
  exceed cost to acquire and serve them?
- **Gaps**: What's missing or hand-waved?

Respond in JSON:
{
  "framework": "Business Model Coherence",
  "components": {
    "revenue_model": { "assessment": "<1-2 sentences>", "clarity": "<clear/vague/missing>" },
    "customer_segments": { "assessment": "<1-2 sentences>", "clarity": "<clear/vague/missing>" },
    "cost_awareness": { "assessment": "<1-2 sentences>", "clarity": "<clear/vague/missing>" },
    "unit_economics": { "assessment": "<1-2 sentences>", "viability": "<viable/questionable/unclear/missing>" }
  },
  "confidence_score": <1-10>,
  "justification": "<1-2 sentences>"
}
```

#### Framework 5: Risk Assessment

```
## Startup Pitch
{pitch_text}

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

Respond in JSON:
{
  "framework": "Risk Assessment",
  "risks": [
    {
      "category": "<technical/market/execution/regulatory/financial>",
      "description": "<1 sentence>",
      "likelihood": "<high/medium/low>",
      "severity": "<high/medium/low>",
      "acknowledged_in_pitch": <true/false>
    }
  ],
  "top_risk": "<the single biggest concern>",
  "confidence_score": <1-10>,
  "justification": "<1-2 sentences>"
}
```

---

### Startup Investment Verdict Prompt

Called AFTER all 5 frameworks are scored. Generates the final verdict.

```
You are synthesizing a startup pitch evaluation. You have 5 framework
analyses below. Provide an objective investment verdict.

## Pitch
{pitch_text}

## Framework Results
{all_framework_results_json}

Synthesize into a final verdict:

{
  "overall_confidence": <average of all 5 framework confidence scores>,
  "investibility": "<strong_yes / lean_yes / neutral / lean_no / strong_no>",
  "one_liner": "<single sentence verdict>",
  "executive_summary": "<3-4 sentence summary covering the strongest and weakest dimensions>",
  "proceed_if": "<1-2 conditions that would need to be true for this to be investible>",
  "walk_away_if": "<1-2 deal-breakers identified>"
}
```

---

## Design Rationale

### Why separate calls per criterion?
If you ask an LLM to score 5 things at once, scores bleed into each other. A submission with great innovation but poor feasibility gets inflated feasibility because the LLM is "impressed." Isolation prevents this.

### Why JSON output?
Structured output means we can reliably parse, store, sort, and display scores programmatically. No regex parsing of prose.

### Why 1-2 sentence justifications instead of full CoT?
Per your preference — keeps reports scannable. The LLM still reasons internally (we just don't dump the full reasoning into the report). If you ever want to audit deeper, we can add a "verbose" mode that captures full reasoning.

### Why no cross-submission comparison in hackathon mode?
Each submission is evaluated in isolation against the rubric. This is critical for:
- **Consistency**: Adding a 6th submission doesn't change scores of the first 5
- **Parallelism**: All submissions can evaluate simultaneously
- **Auditability**: Score X was given because of [reason], not "it was worse than submission Y"

The ranking/comparison happens AFTER scoring, purely mathematically via weighted averages.

### Why no user weights in startup mode?
You specifically asked for this to be abstract/objective. The frameworks score what they score. The final verdict synthesizes all 5 without human-assigned priority. This prevents "I think market size matters most" from biasing toward big-market-bad-execution ideas.
