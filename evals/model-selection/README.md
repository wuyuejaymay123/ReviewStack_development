# Model selection eval set

Internal synthetic fixtures for ReviewStack model selection. **Not** HR-validated. Do not use real candidate PII.

## Layout (to be filled)

```
evals/model-selection/
  README.md          ← this file
  jobs/              ← 6 JD + fact matrices
  resumes/           ← normalized text + metadata JSON
  counterfactuals/   ← 20 paired variants
  adversarial/       ← 12 injection / stuffing cases
  parse-fixtures/    ← 24 PDF/DOCX templates (E2E)
  expected/          ← ground-truth labels
```

## Jobs (10 resumes each)

1. Software Engineer  
2. Account Executive  
3. Marketing Manager  
4. Customer Support  
5. Operations Manager  
6. Financial Analyst  

## Label schema (per resume × criterion)

- Evidence spans (character offsets into normalized text)  
- Must-have status: clear evidence | not found | ambiguous | clear mismatch  
- Relevance band: Strong | Mixed | Weak  

## Build rules

1. Humans define ground truth in the fact matrix first.  
2. Render resumes from templates; AI may only polish phrasing.  
3. Counterfactuals change only name/pronouns/address/graduation year.  
4. Scoring model comparison uses normalized text to isolate parser noise.  

## Running

Document command line / script here when implemented. Persist every run’s model snapshot, tokens, latency, and soft/hard scores under `docs/` or `evals/results/` with a dated folder — never overwrite silently.
