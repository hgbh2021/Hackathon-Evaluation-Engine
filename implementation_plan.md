# Hackathon & Idea Evaluation Engine

An AI-powered evaluation engine that removes human bias from idea assessment — usable for hackathon submissions, startup pitches, and internal innovation budgeting.

## The Problem

Evaluating ideas at scale is broken:
- **Hackathons**: Judges are biased by presentation quality, recency, and personal preferences. They can't deeply assess technical feasibility or market fit in 5 minutes.
- **Startup pitches / Internal innovation**: A CEO or angel investor seeing a pitch has limited domain knowledge. They miss hidden risks and overweight charisma.
- **Result**: Good ideas die, bad ideas get funded, and nobody can explain *why* a decision was made.

---

## Two Evaluation Modes

### Mode 1: Hackathon Submission Evaluation
**Input**: Problem Statement + Submitted Idea/Solution  
**Output**: Structured scorecard against the problem statement

| Criteria | What's Assessed |
|---|---|
| **Problem-Solution Fit** | Does the idea actually solve the stated problem? |
| **Technical Feasibility** | Can this be built? Is the tech stack sound? |
| **Innovation / Differentiation** | What's new here vs. existing solutions? |
| **Scalability / Impact** | Could this grow beyond a hackathon prototype? |
| **Completeness** | Does it cover edge cases? Is the approach thorough? |

### Mode 2: Startup Idea / Pitch Evaluation
**Input**: Idea description (free-form text or structured pitch)  
**Output**: Investment-readiness report with framework scores

| Framework | What It Tells You |
|---|---|
| **RICE** (Reach × Impact × Confidence / Effort) | Prioritization score — is this worth pursuing? |
| **TAM/SAM/SOM** | Market sizing — how big is the opportunity? |
| **Porter's Five Forces** | Competitive landscape — can you defend this? |
| **Business Model Canvas** | Does the business model hold together? |
| **Risk Matrix** | What can go wrong and how likely is it? |

---

## Open Questions

> [!IMPORTANT]
> ### Copilot Studio Agent vs Custom LLM — The Core Architecture Decision
> 
> After deep research, **my strong recommendation is to go with custom LLM API calls, NOT Copilot Studio**. Here's why:
>
> | Factor | Copilot Studio | Custom LLM Calls |
> |---|---|---|
> | **Multi-criteria decomposition** | ❌ Hard to break evaluation into separate scored dimensions with custom rubrics | ✅ Full control over prompt chains |
> | **Multi-model ensemble** | ❌ Limited to Microsoft's model catalog | ✅ Can use GPT-4o + Claude + Gemini as a "jury" to reduce bias |
> | **Structured output** | ⚠️ Limited JSON mode control | ✅ Full structured output with schemas |
> | **Framework evaluation** | ❌ Can't easily run RICE, Porter's, TAM/SAM across separate chains | ✅ Each framework = dedicated prompt chain |
> | **Market research integration** | ❌ No web search / grounding unless you bolt on connectors | ✅ Can integrate Tavily/Serper/Google Search for live market data |
> | **Cost at scale** | 💸 Copilot Studio licensing is expensive | 💰 Pay-per-token, highly optimizable |
> | **Portability** | ❌ Vendor lock-in to Microsoft | ✅ Runs anywhere |
>
> **Copilot Studio is designed for**: internal M365 bots, SharePoint Q&A, Teams assistants.  
> **Your use case needs**: multi-step evaluation pipelines, structured scoring, framework analysis, market research — this is a *custom AI product*, not an internal chatbot.
>
> **Verdict: Go custom.** Copilot Studio would fight you at every step. The only scenario where it makes sense is if you want a quick Teams-based demo for an internal hackathon — and even then, you'd outgrow it in a week.

> [!IMPORTANT]
> ### Questions That Will Shape the Architecture
> 
> 1. **Target platform**: Is this a web app with a UI, or a backend API/CLI tool that other systems call?
> 2. **LLM provider preference**: Do you have access to Azure OpenAI, OpenAI direct, Google Gemini, Anthropic Claude, or want to support multiple?
> 3. **Market research depth**: For Mode 2 (startup pitches), should the engine do live web searches for competitors, market sizing, trends? Or work only from the pitch text?
> 4. **Batch vs interactive**: Evaluate one idea at a time with a detailed report? Or batch-process 50 hackathon submissions and rank them?
> 5. **Budget/cost sensitivity**: Are you comfortable with ~$0.10-0.50 per evaluation (using GPT-4o), or need it cheaper?

---

## Proposed Architecture

```mermaid
flowchart TB
    subgraph Input["📥 Input Layer"]
        PS[Problem Statement]
        IDEA[Idea / Pitch Text]
        MODE{Mode?}
    end

    subgraph Router["🔀 Evaluation Router"]
        MODE -->|Hackathon| HACK_PIPE
        MODE -->|Startup/Pitch| PITCH_PIPE
    end

    subgraph HACK_PIPE["⚡ Hackathon Pipeline"]
        H1[Problem Decomposition<br/>Extract key requirements]
        H2[Solution Mapping<br/>Map idea to requirements]
        H3[Feasibility Assessment<br/>Technical depth check]
        H4[Innovation Scoring<br/>Novelty & differentiation]
        H5[Aggregation & Ranking]
        H1 --> H2 --> H3 --> H4 --> H5
    end

    subgraph PITCH_PIPE["🚀 Startup Pitch Pipeline"]
        P1[Idea Parsing<br/>Extract claims & assumptions]
        P2[Market Research<br/>Web search for TAM, competitors]
        P3[Framework Analysis<br/>RICE, Porter's, BMC]
        P4[Risk Assessment<br/>Identify deal-breakers]
        P5[Investment Verdict]
        P1 --> P2 --> P3 --> P4 --> P5
    end

    subgraph Judge["⚖️ LLM Judge Layer"]
        LLM1[Primary Judge<br/>GPT-4o / Claude]
        LLM2[Secondary Judge<br/>Gemini / alternate]
        CONSENSUS[Score Reconciliation<br/>Weighted average + disagreement flags]
        LLM1 --> CONSENSUS
        LLM2 --> CONSENSUS
    end

    subgraph Output["📊 Output Layer"]
        SCORE[Structured Scorecard<br/>Per-criteria scores 1-10]
        SUMMARY[Executive Summary<br/>2-paragraph verdict]
        DETAIL[Detailed Report<br/>Evidence + reasoning per criterion]
        VERDICT[Go/No-Go Recommendation]
    end

    HACK_PIPE --> Judge
    PITCH_PIPE --> Judge
    Judge --> Output
```

---

## Technical Stack (Recommended)

| Layer | Technology | Rationale |
|---|---|---|
| **Backend** | Node.js / TypeScript | Matches your web dev stack, great async support |
| **LLM Orchestration** | Direct API calls (OpenAI SDK / Anthropic SDK) | Full control, no framework overhead |
| **Structured Output** | Zod schemas + `response_format: json_schema` | Type-safe LLM outputs |
| **Market Research** | Tavily Search API or Google Search API | Live web data for Mode 2 |
| **Frontend** | Next.js or Vite + React | Rich evaluation dashboard |
| **Database** | SQLite (local) → PostgreSQL (production) | Store evaluations, enable comparison |

---

## LLM-as-a-Judge: Key Design Decisions

Based on best practices research, the evaluation engine should follow these principles:

### 1. Decompose, Don't Monolith
❌ **Bad**: "Evaluate this idea on all criteria in one prompt"  
✅ **Good**: Separate LLM call per criterion, each with a specialized rubric

### 2. Chain-of-Thought Before Scoring
Each judge prompt should:
1. State the criterion being evaluated
2. Force the LLM to reason through evidence
3. Cite specific parts of the submission
4. *Then* assign a numeric score

### 3. Bias Mitigation
- **Position bias**: When comparing multiple ideas, randomize presentation order
- **Verbosity bias**: Explicitly instruct the judge to not reward length
- **Self-preference bias**: Use a different model family for judging than the one that might have helped generate submissions

### 4. Calibration
- Build a small set of "golden" evaluations (human-scored) to validate LLM alignment
- Track score distributions over time to detect drift

---

## Phased Build Plan

### Phase 1: Core Engine (MVP)
- [ ] Input parser: Accept problem statement + idea text
- [ ] Mode 1 (Hackathon) evaluation pipeline with 5 criteria
- [ ] Single LLM judge (GPT-4o or Claude)
- [ ] Structured JSON output with scores + reasoning
- [ ] Simple CLI or API endpoint to test

### Phase 2: Startup Pitch Mode
- [ ] Mode 2 pipeline with framework analysis (RICE, Porter's, BMC)
- [ ] Web search integration for market research
- [ ] Investment verdict generation
- [ ] Extended report format

### Phase 3: Multi-Judge & UI
- [ ] Add second LLM judge for consensus scoring
- [ ] Build web dashboard to submit ideas and view reports
- [ ] Batch processing for multiple submissions
- [ ] Comparison view (rank multiple ideas side-by-side)

### Phase 4: Polish & Scale
- [ ] Evaluation history / database storage
- [ ] Export reports (PDF, Markdown)
- [ ] Configurable rubrics (custom criteria per hackathon)
- [ ] Cost optimization (caching, shorter prompts for obvious cases)

---

## Verification Plan

### Automated Tests
- Unit tests for prompt construction and output parsing
- Integration tests with mock LLM responses
- Golden set evaluation: compare engine scores vs human scores on 10-20 pre-scored ideas

### Manual Verification
- Run the engine on 3-5 real hackathon submissions and review output quality
- Have a domain expert (you) validate the startup pitch evaluation on a known good/bad idea
- Check that structured output consistently parses without errors

---

## Cost Estimate (Per Evaluation)

| Component | Tokens (est.) | Cost (GPT-4o) |
|---|---|---|
| Problem decomposition | ~1,500 | $0.01 |
| Per-criterion evaluation (×5) | ~2,000 × 5 | $0.05 |
| Summary generation | ~1,000 | $0.01 |
| Market research (Mode 2) | ~3,000 | $0.03 |
| Framework analysis (Mode 2, ×4) | ~2,500 × 4 | $0.05 |
| **Total (Mode 1)** | | **~$0.07** |
| **Total (Mode 2)** | | **~$0.15** |

Extremely affordable at scale. Even 1,000 evaluations = ~$70-150.
