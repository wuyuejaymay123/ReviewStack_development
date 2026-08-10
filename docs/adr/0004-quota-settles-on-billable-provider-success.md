# Quota settles when a billable provider call succeeds

Screening reserves Quota at Batch start. Settlement used to require a successful Analysis Result; provider OCR/LLM costs could then be incurred while Quota was released on failure. We decided that **any successful billable provider call** (paid OCR or scoring-model completion) **settles** the reserved unit—even if the Analysis Run ends failed or incomplete. Pure parse failures, duplicates, and cancel-before-work still release. Rubric generation stays outside analysis Quota, limited to **5 successful generations per Job Posting per UTC day**. Retry always consumes a new reservation. Users are told when a failed run still used Quota.

**Status:** accepted
