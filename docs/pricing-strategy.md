# Pricing Strategy

Snapshot date: **2026-07-20** (update when vendor prices or Paddle fees change).

## Positioning

Mid-price, trustworthy single-HR tool with evidence — not a race-to-bottom bulk scanner. One paid tier at launch; all core features unlocked.

## Prices (USD)

| Item | Price | Entitlement |
|------|-------|-------------|
| Subscription | `$59 / month` | 500 resume analyses / billing period |
| Top-up | `$19 / 100` | Active subscribers only |
| Trial | Free, no card | 10 analyses, 1 Active job |

- No annual plan / multi-tier at launch.
- No per-page or per-token surcharge inside the 20-page file cap.
- Tax/VAT: collected by Paddle at checkout; list prices are pre-tax.
- Price lock: 12 months from first paid subscribe; then ≥30 days notice before increase.
- Refunds: none except where law requires — disclose pre-pay.

## Quota rules

- One successful Analysis Result = one analysis.
- Exact duplicate / parse fail / no valid result → no charge.
- Rubric re-run that succeeds → charge again.
- Rubric generation → no Quota charge (rate-limited).
- Monthly entitlement resets on successful Paddle renewal; **no rollover**.
- Consume soonest-expiring monthly first, then top-ups.
- Top-ups persist while subscribed; after cancel, **locked 12 months** (restored if resubscribe in window).
- UI: warn at 80% / 100%; show estimate before batch; **no** auto top-up.

## Access states

| State | Write (upload/analyze) | Read / delete / CSV |
|-------|------------------------|---------------------|
| Trial with remaining Quota | Yes (1 Active job) | Yes |
| Paid active | Yes | Yes |
| Past-due grace (3 days) | Yes | Yes |
| Read-only (canceled period end, grace over, trial empty) | No | Yes |

## Unit economics (Paddle MoR)

Assumed fee: **5% + $0.50** per successful charge (no monthly fee). Buyer pays tax separately.

| Charge | Gross | Fee | Net to seller |
|--------|-------|-----|---------------|
| `$59` sub | 59.00 | 2.95 + 0.50 = 3.45 | **55.55** |
| `$19` top-up | 19.00 | 0.95 + 0.50 = 1.45 | **17.55** |

### AI cost budget (scoring)

Provisional: Luna @ ~`$1 / 1M in`, `$6 / 1M out`.  
Typical ~6500 in + 800 out ≈ **`$0.0113` / resume**.  
Guardrails: average **`$0.015`**, P95 **`$0.03`** per successful analysis — alert and stop automatic expansion; do not silently downgrade model.

### Contribution sketch (full 500 analyses)

- Net sub: `$55.55`
- AI @ `$0.0113` → ~`$5.65`; @ `$0.015` → `$7.50`
- Variable margin vs net ≈ **81–90%+** at moderate usage (excludes founder time, FX on payout). Monitor if P95 cost sticks near `$0.03`.

Fixed baseline ideal: Vercel Pro ~`$20`, Clerk/Sentry free tiers, Convex low usage.

## Cohort review gates

Revisit pricing after **30 paid Accounts or 8 weeks**.  
Health floors: ≥15% trial→paid among those finishing 10 analyses; ≥60% month-2 paid retention; ≥80% variable margin.  
Also watch: usage depth, exhaustion, top-up rate, payment failures, chargebacks, cancel reasons, cost P50/P95.

## Configurability

Prices and entitlements should be config/env-driven in code — this doc is the source of truth for launch defaults, not hardcoded magic only in UI copy.
