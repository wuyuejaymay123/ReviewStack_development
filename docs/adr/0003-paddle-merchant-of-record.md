# Paddle as Merchant of Record

Billing uses Paddle MoR (Checkout, customer portal, signed webhooks) behind a Payment Provider interface. Stripe is not used for v1 because a mainland China individual cannot open Stripe as the seller of record.

**Why:** Paddle supports individual / sole-trader KYC, collects sales tax/VAT as MoR, and fits USD SaaS subscriptions for US buyers. Abstracting payments keeps a future Stripe (or other) path without rewriting quota logic.

**Consequences:** Fees are higher than raw card processing (budget **5% + $0.50** per successful charge). Live charging requires Paddle KYC. Legal seller name on receipts follows Paddle rules; product brand remains ReviewStack. Sandbox and Live must stay strictly separated.

**Status:** accepted
