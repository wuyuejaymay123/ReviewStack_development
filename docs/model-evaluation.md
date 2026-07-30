# Model Evaluation

Offline selection process for rubric generation and resume scoring. Results produce a report only — **human approve** before publishing a Model Policy Version. First paid traffic may ship on provisional models (see [model-policy.md](./model-policy.md)); eval is parallel, not a silent production A/B.

## Dataset

See [../evals/model-selection/README.md](../evals/model-selection/README.md).

- 6 SMB roles × 10 resumes = **60** synthetic English resumes
- Founder-built fact matrix; AI may polish wording only
- Labels: criterion evidence, must-have status, Strong / Mixed / Weak band (no exact rank requirement within band)
- 20 counterfactual name/pronoun/address/grad-year pairs
- 12 injection / keyword-stuffing cases
- Scoring eval uses normalized text; separate 24-file PDF/DOCX set for parse + redact + model E2E
- **Not** US-HR validated — never claim otherwise

## Matrix

**Scoring:** Luna Low, Luna Medium, Terra Low, Terra Medium — each config × 60 resumes × **3** repeats.  

**Rubric generation:** Terra Medium, Sol Low, Sol Medium — must emit 3–6 job-relevant criteria, weights 100%, full 0–4 anchors, flag high-risk/protected asks.

Record per run: model snapshot, reasoning effort, Prompt/Schema versions, price snapshot, tokens, latency, errors, outputs.

## Scoring

1. Apply **hard gates** (see model-policy). Fail → disqualified.  
2. Soft quality: cross-band order 40% · criterion judgment 30% · rationale usefulness 20% · evidence coverage 10%.  
3. Among configs within **3 soft points** of best, pick **lowest cost**; if gap >3 points, pick higher quality.  
4. One global scoring config for v1 — no per-job routing, no customer Fast/Accurate toggle.

## Latency & cost gates

- Single-resume model P95 ≤ **45s**
- 100-resume batch @ 5-way concurrency P95 ≤ **15 min**
- Cost: avg ≤ `$0.015`, P95 ≤ `$0.03` (pricing guardrail)
- If cheaper model fails quality but costlier passes over budget: optimize prompt/output first; else change price/quota — **never** relax safety gates
