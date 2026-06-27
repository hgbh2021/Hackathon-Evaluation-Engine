# Design Document — HackEval Engine

> The definitive "what we're building" spec. Everything we brainstormed, consolidated.

---

## 1. Product Overview

**HackEval** is a local-first, LLM-powered evaluation engine for two use cases:

| | Hackathon Mode | Startup Pitch Mode |
|---|---|---|
| **Purpose** | Score submissions against a hackathon's problem statement | Assess an idea's investibility through analytical frameworks |
| **Input** | Problem statement + submission text | Pitch/idea description (free text) |
| **Output** | Brief scorecard + short overall feedback | Deep framework analysis + investment verdict |
| **Tone** | Concise, score-focused | Explanatory, analytical |
| **Weighting** | Judge-configurable weighted averages | No human weighting (abstract, objective) |
| **Processing** | One submission per pass (no batching) | One idea per pass |

**Who runs it**: Individual judges/evaluators, locally on their machine, with their own LLM API key.

---

## 2. User Flows

### Flow A: Hackathon Evaluation

```
Judge opens app
  → Selects "Hackathon Mode"
  → Enters problem statement (once, reused across submissions)
  → Configures rubric:
      - Default: 5 criteria (can add/remove)
      - Assigns weight to each criterion (e.g., Problem Understanding: 2x, Innovation: 1x)
  → Enters submission text (one at a time)
  → Clicks "Evaluate"
  → Engine runs 5 parallel LLM calls (one per criterion)
  → Engine runs 1 summary call
  → Results appear:
      - Per-criterion scores (1-10) with 1-2 line justification each
      - Weighted final score
      - Overall feedback (medium paragraph)
  → Judge enters next submission
  → After all submissions: sortable leaderboard view
```

### Flow B: Startup Pitch Evaluation

```
User opens app
  → Selects "Startup Pitch Mode"
  → Enters idea/pitch text
  → Clicks "Evaluate"
  → Engine runs 5 sequential/parallel framework calls
  → Engine runs 1 verdict call (takes all framework outputs as input)
  → Results appear:
      - Per-framework confidence score (1-10) with explanatory analysis
      - Final verdict with investibility rating
      - Executive summary synthesizing all frameworks
```

---

## 3. Output Formats

### 3A. Hackathon Output (Per Submission)

Brief and scannable. Judges review many submissions — density matters.

```json
{
  "submission_id": "sub_001",
  "problem_statement": "...",
  "criteria_scores": [
    {
      "criterion": "Problem Understanding",
      "score": 8,
      "weight": 2,
      "justification": "Correctly identifies the data fragmentation issue and targets SMB users, matching the problem statement's focus."
    },
    {
      "criterion": "Solution Quality",
      "score": 6,
      "weight": 1.5,
      "justification": "API-first approach is sound, but the data sync architecture has a single point of failure that isn't addressed."
    },
    {
      "criterion": "Innovation & Creativity",
      "score": 7,
      "weight": 1,
      "justification": "The use of event sourcing for real-time sync is a smart choice that differentiates from CRUD-based competitors."
    },
    {
      "criterion": "Feasibility & Practicality",
      "score": 5,
      "weight": 1.5,
      "justification": "Claims sub-100ms sync across regions but doesn't address eventual consistency trade-offs or infrastructure costs."
    },
    {
      "criterion": "Completeness & Depth",
      "score": 6,
      "weight": 1,
      "justification": "Covers the happy path well but no mention of error recovery, data migration, or onboarding experience."
    }
  ],
  "weighted_score": 6.57,
  "overall_feedback": "A solid submission that demonstrates genuine understanding of the problem and brings a creative technical angle with event sourcing. The core architecture is promising, but the team hasn't sufficiently addressed infrastructure realities — the sub-100ms claim lacks backing, and there's no discussion of failure modes or data consistency trade-offs. With more depth on operational feasibility, this could be a top-tier submission."
}
```

**Characteristics:**
- Each justification: exactly 1-2 lines, cites specific evidence
- Overall feedback: one medium paragraph (~60-80 words), covers what went right, what went wrong, net assessment
- No recommendations, no suggestions for improvement

---

### 3B. Startup Pitch Output

Explanatory and analytical. The reader wants to *understand* the idea's strengths and gaps.

```json
{
  "pitch_id": "pitch_001",
  "frameworks": [
    {
      "framework": "RICE Score",
      "confidence_score": 6,
      "analysis": {
        "reach": {
          "score": 7,
          "reasoning": "The pitch targets the $45B Indian SMB market with an estimated 63M businesses. The initial segment — retail shops with 2-10 employees — is clearly defined and represents roughly 12M businesses. However, the pitch doesn't explain the go-to-market channel to actually reach these businesses, which is the harder problem in SMB SaaS. Organic growth assumptions ('they'll tell other shopkeepers') are optimistic without evidence."
        },
        "impact": {
          "score": 8,
          "reasoning": "The claim of saving 4-6 hours per week on inventory management is credible for manual-process shops. This is a genuine painkiller — inventory mismanagement is cited as the #2 reason small retailers fail. The pitch includes a specific customer quote from pilot testing, which strengthens the impact claim considerably."
        },
        "confidence": {
          "score": 5,
          "reasoning": "The pitch mentions '15 pilot users' but doesn't share retention data, willingness-to-pay validation, or churn. Pilot usage alone is weak evidence — free tools always get some adoption. The absence of revenue data or binding LOIs at this stage is a gap."
        },
        "effort": {
          "score": 6,
          "reasoning": "Building a mobile-first inventory app is well-understood technically, and the team claims a working prototype. However, multi-language support (Hindi, Tamil, Telugu) for voice input adds significant NLP complexity that the pitch underestimates. Estimated 4-month timeline to production seems aggressive."
        }
      },
      "rice_composite": 46.7,
      "justification": "Moderate RICE score. Strong problem-market fit but the confidence dimension drags the score — the pitch needs harder evidence of customer willingness to pay."
    },
    {
      "framework": "Market Viability",
      "confidence_score": 7,
      "analysis": {
        "tam": "The Indian retail tech market is well-documented at $4.2B (2025), growing at ~18% CAGR. The pitch's TAM figure of $5B is slightly optimistic but in the right ballpark. Credible.",
        "sam": "Narrowing to SMBs with <10 employees who currently use no software gives a SAM of roughly $800M-1.2B. The pitch doesn't explicitly calculate this but the logic holds.",
        "som": "The pitch claims $2M ARR in year 1 from 5,000 paying shops at ~$33/month. This implies a 0.04% penetration of the target segment, which is realistic for a bootstrapped startup. The pricing feels low — comparable tools charge $50-80/month — but underpricing for adoption is a valid strategy.",
        "market_trend": "growing",
        "gaps": "No discussion of regulatory changes (GST compliance requirements could be an accelerant or a blocker). No mention of seasonal patterns in retail that affect adoption timing."
      },
      "justification": "Strong market framing. The TAM→SAM→SOM funnel is logical and the sizing is grounded. Missing regulatory awareness is a minor gap."
    },
    {
      "framework": "Competitive Moat",
      "confidence_score": 4,
      "analysis": {
        "barriers_to_entry": "Weak. The pitch doesn't identify any proprietary technology, data advantage, or regulatory moat. A mobile inventory app is buildable by any competent team in 3-4 months. The only mentioned differentiator — vernacular voice input — is rapidly becoming commoditized via Google/Azure speech APIs.",
        "existing_alternatives": "The pitch acknowledges Khatabook and Vyapar as competitors but dismisses them as 'accounting-focused, not inventory-focused.' This is partially true but both are actively expanding into inventory management. Tally, while desktop-based, remains dominant in Indian SMB accounting and is moving to mobile. The competitive threat is higher than the pitch suggests.",
        "substitute_risk": "Medium. WhatsApp-based business tools and simple spreadsheet solutions are the real substitutes — they're free and already adopted. The pitch needs to explain why a shopkeeper would download yet another app.",
        "buyer_power": "High. SMB customers are extremely price-sensitive, have near-zero switching costs, and will churn at the first price increase. The pitch doesn't address retention strategy."
      },
      "justification": "The weakest dimension. No clear moat, strong existing competitors expanding into the same space, and high buyer power. The pitch needs a defensibility story beyond 'we do inventory specifically.'"
    },
    {
      "framework": "Business Model Coherence",
      "confidence_score": 5,
      "analysis": {
        "revenue_model": "Freemium with premium tier at ₹999/month (~$12). Clear and simple model, but the pitch doesn't define what's in the free tier vs premium. If the free tier is too generous, conversion will be <2%. If too limited, adoption stalls. This is the core tension the pitch doesn't resolve.",
        "customer_segments": "Primary: retail shops with 2-10 employees. Secondary: wholesale distributors (mentioned once, not developed). The primary segment is clear but the secondary feels like scope creep at this stage.",
        "cost_awareness": "The pitch mentions 'cloud hosting and 2 engineers' as primary costs but doesn't estimate CAC (customer acquisition cost). For SMB SaaS in India, CAC is typically $30-80 per customer. At $12/month pricing, payback period is 3-7 months — tight but workable IF churn is low.",
        "unit_economics": "Questionable at current pricing. LTV/CAC ratio is likely <3x given the high churn environment of SMB. The pitch would benefit from showing a path to $20-30/month ARPU through add-on services."
      },
      "justification": "The model is understandable but economically thin. Pricing may be too low for the cost structure, and the freemium boundary is undefined — a critical gap."
    },
    {
      "framework": "Risk Assessment",
      "confidence_score": 6,
      "analysis": {
        "risks": [
          {
            "category": "market",
            "description": "Khatabook/Vyapar expand into full inventory management, outspending on acquisition",
            "likelihood": "high",
            "severity": "high",
            "acknowledged_in_pitch": false
          },
          {
            "category": "financial",
            "description": "Unit economics don't work at ₹999/month pricing in a high-churn segment",
            "likelihood": "medium",
            "severity": "high",
            "acknowledged_in_pitch": false
          },
          {
            "category": "technical",
            "description": "Vernacular voice input across 5+ Indian languages adds unexpected complexity and cost",
            "likelihood": "medium",
            "severity": "medium",
            "acknowledged_in_pitch": false
          },
          {
            "category": "execution",
            "description": "SMB sales in India requires feet-on-the-ground distribution, not product-led growth",
            "likelihood": "high",
            "severity": "medium",
            "acknowledged_in_pitch": false
          }
        ],
        "top_risk": "Well-funded competitors (Khatabook, Vyapar) expanding into inventory management with larger sales teams and deeper pockets"
      },
      "justification": "The pitch doesn't proactively address any of its top risks. The combination of high competitive threat and thin unit economics makes this a fragile proposition without a clear defensive wedge."
    }
  ],
  "verdict": {
    "overall_confidence": 5.6,
    "investibility": "lean_no",
    "one_liner": "Real problem, validated need, but no moat and fragile economics in a market where well-funded competitors are closing in.",
    "executive_summary": "The pitch identifies a genuine pain point in SMB inventory management and shows early signs of product-market fit with 15 pilot users. Market sizing is credible and the team demonstrates understanding of the target customer. However, the lack of competitive moat is the critical gap — vernacular voice input is not defensible, and Khatabook/Vyapar are actively expanding into this space with 100x the resources. The unit economics at ₹999/month are thin for an SMB segment with high churn and high CAC. For this to become investible, the team would need to demonstrate either (a) a data or distribution advantage competitors can't replicate, or (b) a path to 3x the current ARPU through value-added services.",
    "proceed_if": "The team can demonstrate >60% 6-month retention from pilot users AND a credible distribution channel beyond organic growth.",
    "walk_away_if": "Khatabook or Vyapar launch a dedicated inventory module, or pilot churn exceeds 40% in the first 3 months."
  }
}
```

**Characteristics:**
- Each framework analysis: explanatory, ~150-200 words per framework, cites specifics from the pitch
- Total analysis body: ~800-1000 words across all frameworks
- Verdict: standalone summary that doesn't require reading each framework
- `proceed_if` / `walk_away_if`: actionable conditions, not vague advice
- No recommendations or suggestions — pure assessment

---

## 4. Rubric Configuration (Hackathon Mode)

Judges can customize before evaluation begins:

```
Default Rubric:
┌──────────────────────────┬────────┐
│ Criterion                │ Weight │
├──────────────────────────┼────────┤
│ Problem Understanding    │  2.0   │
│ Solution Quality         │  2.0   │
│ Innovation & Creativity  │  1.5   │
│ Feasibility & Practic... │  1.5   │
│ Completeness & Depth     │  1.0   │
├──────────────────────────┼────────┤
│ [+ Add Custom Criterion] │        │
└──────────────────────────┴────────┘
```

**Adding a custom criterion** requires:
- **Name**: e.g., "Environmental Impact"
- **Description**: What should the LLM evaluate? (used in the prompt)
- **Weight**: Numeric multiplier

The engine dynamically generates a prompt for custom criteria using the same template structure as the default 5.

---

## 5. Finalized Prompts

### 5A. Hackathon — System Prompt

```
You are a rigorous, impartial hackathon judge. You evaluate one
submission against one criterion at a time.

Rules:
- Score ONLY on the specified criterion. Ignore all others.
- Do NOT reward verbose or well-written text. Substance over style.
- Be calibrated: most submissions land in 4-7. Reserve 8+ for
  genuinely impressive work. Use 1-3 only for clear failures.
- Your justification must be exactly 1-2 sentences citing specific
  evidence from the submission text. No more.
- If the submission doesn't address the criterion at all, score 1-2.

Scoring Scale:
  1-2  → Fundamentally flawed, missing, or not addressed
  3-4  → Weak attempt, major gaps or misconceptions
  5-6  → Adequate, meets basic expectations but nothing notable
  7-8  → Strong, demonstrates clear thought and competence
  9-10 → Exceptional, would impress domain experts
```

### 5B. Hackathon — Criterion Prompt Template

```
## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Evaluate: {criterion_name}
{criterion_description}

Respond ONLY with this JSON:
{
  "criterion": "{criterion_name}",
  "score": <1-10>,
  "justification": "<1-2 sentences with specific evidence>"
}
```

**Default criterion descriptions:**

| Criterion | Description in Prompt |
|---|---|
| Problem Understanding | Does this submission demonstrate a clear understanding of the problem? Does it correctly identify the core challenge, address the right audience, and acknowledge stated constraints? Or does it solve a different problem? |
| Solution Quality | Is the proposed solution logically sound and well-structured? Does the approach follow from the problem? Is the architecture coherent? Do the technical choices fit the problem? Does it solve rather than just describe? |
| Innovation & Creativity | Does this offer a novel or creative approach? Is there a unique angle or unexpected combination of ideas? Note: novelty must also be sensible — creative but impractical scores low. |
| Feasibility & Practicality | Could this realistically be built and deployed? Are technical assumptions realistic? Does it rely on accessible technology? Are scale and cost estimates reasonable? Flag hand-waving. |
| Completeness & Depth | Has the team thought through this thoroughly? Are edge cases considered? Failure modes? User experience? Scalability? Or is it surface-level? |

### 5C. Hackathon — Summary Prompt

```
You are writing a brief evaluation summary for a hackathon submission.
You have the per-criterion scores below.

## Problem Statement
{problem_statement}

## Submission
{submission_text}

## Criterion Scores
{scores_json}

## Weighted Final Score: {weighted_score}/10

Write a single paragraph (60-80 words) assessing this submission.
Cover what went well, what fell short, and your net assessment.
Do NOT include recommendations or suggestions for improvement.
Be direct and specific — reference actual content from the submission.

Respond ONLY with this JSON:
{
  "overall_feedback": "<single paragraph, 60-80 words>",
  "verdict": "<one phrase, e.g. 'Strong concept, weak execution'>"
}
```

### 5D. Startup — System Prompt

```
You are an experienced startup analyst evaluating a pitch through
a specific analytical framework. You are objective and evidence-based.

Rules:
- Evaluate ONLY through the lens of the specified framework.
- Base analysis SOLELY on what the pitch states. Do not fill in gaps
  with optimistic assumptions.
- Where the pitch is vague, explicitly flag it as a gap.
- Write explanatory analysis — the reader should understand your
  reasoning, not just see a number. Each component assessment should
  be a substantive paragraph (3-5 sentences).
- Be calibrated: most early-stage pitches have significant gaps.
  7+ means the pitch provides strong, specific evidence.

Confidence Scale (1-10):
  1-2  → Pitch provides almost no relevant information
  3-4  → Major gaps, critical questions unanswered
  5-6  → Partially addressed, some substance but significant unknowns
  7-8  → Well-addressed, clear thinking with minor gaps
  9-10 → Thorough, would satisfy a diligent investor
```

### 5E. Startup — Framework Prompts

*(Same 5 prompts as in prompt_design.md but with updated instruction for explanatory reasoning — each component reasoning should be a substantive paragraph of 3-5 sentences, not a one-liner)*

### 5F. Startup — Verdict Prompt

```
You are writing the final investment verdict for a startup pitch.
You have 5 framework analyses below. Your job is to synthesize them
into a single, authoritative assessment.

## Pitch
{pitch_text}

## Framework Results
{all_framework_results_json}

Write your verdict. This should stand alone — a reader who skips the
framework details should fully understand the assessment from this alone.

Include your own assessment beyond just summarizing the frameworks.
Where frameworks conflict, explain which signal you weight more and why.

Respond ONLY with this JSON:
{
  "overall_confidence": <average of 5 framework confidence scores, 1 decimal>,
  "investibility": "<strong_yes / lean_yes / neutral / lean_no / strong_no>",
  "one_liner": "<single sentence verdict>",
  "executive_summary": "<3-5 sentences. Cover strongest dimension, weakest dimension, and the key tension. Add your own synthesis beyond the framework scores.>",
  "proceed_if": "<1-2 specific, testable conditions>",
  "walk_away_if": "<1-2 specific deal-breakers>"
}
```

---

## 6. UI Screens

### Screen 1: Home / Mode Selection
- App title + tagline
- Two large cards: "Hackathon Evaluation" / "Startup Pitch Analysis"
- API key configuration (persisted locally)

### Screen 2: Hackathon Setup
- Text area: Problem Statement (large, persistent across submissions)
- Rubric configurator: table of criteria + weights, add/remove buttons
- "Next: Enter Submissions" button

### Screen 3: Hackathon Submission Entry
- Text area: Submission text
- Submission label/ID (auto-incremented, editable)
- "Evaluate" button → shows progress (criteria being evaluated)
- Results appear inline below
- "Evaluate Another" button to add next submission

### Screen 4: Hackathon Leaderboard
- Table: all evaluated submissions
- Columns: Submission ID, each criterion score, weighted total, verdict
- Sortable by any column
- Click any row → expands to show full report (justifications + overall feedback)

### Screen 5: Startup Pitch Entry
- Text area: Pitch/idea text (large)
- "Analyze" button → shows progress (frameworks being evaluated)

### Screen 6: Startup Results
- Header: one-liner verdict + investibility badge (color-coded)
- 5 framework cards, each showing:
  - Framework name + confidence score (with visual indicator)
  - Expandable detailed analysis
- Bottom: Executive summary, proceed_if, walk_away_if

---

## 7. Key Constraints

| Constraint | Decision |
|---|---|
| No batching | Each submission evaluated in its own LLM pass. No cross-contamination. |
| No recommendations | Reports assess, they don't advise. |
| No presentation scoring | We deliberately don't score writing quality / presentation. |
| No PDF/video/deck input | Text only. |
| Local-first | Runs on judge's machine. No server, no accounts, no shared state. |
| Judge provides API key | Stored locally, never transmitted anywhere. |
| Per-judge auditability | All evaluations stored locally with timestamps. Judge can review their scoring history. |
