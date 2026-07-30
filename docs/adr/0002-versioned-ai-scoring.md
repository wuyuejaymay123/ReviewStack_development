# Versioned AI scoring with backend totals

Scoring always runs against an immutable Scoring Rubric Version plus Model Policy Version. The model emits anchored criterion ratings and evidence quotes only; the backend verifies quotes against extracted text and computes the weighted 0–100 total.

**Why:** HR must be able to explain scores; silent model upgrades must not rewrite history; totals must not drift from prompt wording. Stateless OpenAI Responses calls with `store: false` minimize retained application state at the provider.

**Trade-offs:** We forgo provider-side file upload, conversations, and Batch API cost savings to keep a smaller retention surface and predictable latency. Changing models or prompts requires a new Model Policy Version and offline eval — no per-resume fallback to a different model.

**Status:** accepted
