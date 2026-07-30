# Product Risks & Acceptance

Known risks accepted for ReviewStack v1 launch. Do not market around these as “solved.”

## Accepted high risks

| Risk | Decision | Mitigation |
|------|----------|------------|
| NYC Local Law 144 | Warn + customer attestation; do not block | No compliance claims; keep audit of attestation + rubric version; plan later legal review |
| Incident notification | Notify customers after full investigation | Disclose in Terms; prefer eventual “prompt preliminary notice” |
| Charge before formal model eval pass | Allowed | Kill switch; no auto-reject; versioned Model Policy; re-run with charge if upgraded |
| No external HR validation of eval set | Founder-labeled synthetic set only | Never claim “HR-validated” |
| Support email only, no SLA | Accepted UX risk | Clear expectations on site |
| Template ToS/Privacy (not lawyer-reviewed yet) | Allowed for launch | No “attorney reviewed” claims; refine later |
| Mainland founder vendor billing | Founder-owned path | Stable AI+hosting payment before Live charge |

## Quality & safety risks to test

- Protected attributes leaking into scores
- Resume prompt injection / keyword stuffing
- Hallucinated or non-matching evidence quotes
- Model drift after silent provider alias change
- Double Quota charge / failed webhook idempotency
- Incomplete cascade delete
- Truncated model output without free retry

## Acceptance scenarios (must pass before paid launch)

1. Corrupt / encrypted / oversized file → clear error, **no Quota charge**
2. Batch partial failure → successes kept & charged; failures released
3. Rubric version bump → estimate shown; successful re-runs charge again
4. Must-have unknown / not found → evidence language, not silent Fail
5. Delete job/batch while running → cancel in-flight, cascade data
6. Trial / monthly / top-up consumption order correct
7. Past-due: 3-day full grace then read-only; voluntary cancel: immediate read-only at period end
8. NYC job: warning + attestation recorded
9. Kill switch off: no new writes; view/delete OK
10. Account delete: confirms cascade; billing cancel guidance shown

## Explicit non-claims

Do not claim: Local Law 144 compliance, lawyer-approved policies, formal model certification, HR-panel validation, “best candidate” / auto-hire outcomes.
