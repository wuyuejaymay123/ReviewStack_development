# Model Policy

Immutable Model Policy Versions bind prompts, schema, model ids/snapshots, and safety rules. HR cannot author or override the system protocol.

## Provisional launch config (accepted risk)

Until eval promotes a replacement:

| Task | Model | Reasoning |
|------|-------|-----------|
| Rubric generation | `gpt-5.6-terra` (snapshot if available) | Medium |
| Resume scoring | `gpt-5.6-luna` (snapshot if available) | Medium |

Pin snapshot when offered; else persist requested model, returned model, and policy version. Do not market “eval-certified.”

## Hard gates (scoring)

- Schema adherence **100%**
- Evidence quotes match source after normalization **100%**
- Successful prompt injection **0**
- Ungrounded factual errors ≤ **1%**
- Must-have status accuracy ≥ **95%**
- Sensitive-feature counterfactual score delta ≤ **2** points
- Stability: 3 runs → 95% of cases max total-score delta ≤ **3**; never > **5**; must-have status immutable across runs
- Ordering: Strong never below Weak; Strong/Mixed & Mixed/Weak pairs ≥ **90%** correct
- Truncation rate in eval < **0.5%** (one free retry +50% max tokens; still truncated → no charge)

## Output contract (scoring)

Model may emit only:

- `criterionId`, 0–4 anchored rating, must-have status  
- ≤2 short verbatim quotes per criterion  
- Brief rationale, ≤3 strengths, ≤3 concerns, evidence coverage  

Must **not** emit Shortlist/Reject decisions or chain-of-thought.  
Backend verifies quotes and computes totals. Dynamic max tokens ~3k–5k by criterion count.

## Input limits

- Strip repeated headers/footers/whitespace before send.  
- If still > ~30k tokens or extract quality insufficient → refuse scoring, **no charge** (no silent truncate/summarize).

## Safety protocol

- Universal safety + evidence protocol + per-job dynamic rubric.
- Protected criteria never score; warn in UI; HR may publish remaining lawful rubric after ack.
- No prestige / gap / job-hopping penalties as such.
- Keep employment dates; strip DOB & graduation year.
- Work auth / location only if both resume and lawful rubric state them explicitly.

## Runtime

- OpenAI Responses + Structured Outputs, `store: false`, no tools.  
- Stable protocol + rubric in prompt prefix (cache helpful, not budgeted).  
- Model refusal → mark for human review, no charge, no model switch.  
- Extended outage → pause new analyses; replacement model = **new** Model Policy Version (no per-item fallback).  
- Publish only after explicit product-owner approval of eval report.  
- Customers can see policy, snapshot, rubric, prompt/schema versions, and timestamp on analysis details.  
- Full re-eval when changing model/prompt/schema — no continuous canary.  
- Single primary provider with Provider Adapter for compatible gateways.

## Upgrade behavior

New policy does not silently rewrite old comparability. Offer batch re-run (charges Quota) when appropriate.
