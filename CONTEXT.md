# ReviewStack

ReviewStack is an AI-assisted resume review workspace for small US HR teams. AI scores resumes against a confirmed rubric with evidence; humans make the hiring call.

## Language

### Identity & tenancy

**User**:
A signed-in person via Google or Microsoft (Clerk). Owns credentials, not billing or resume data alone.
_Avoid_: Customer, member, profile

**Account**:
The tenant that owns jobs, resumes, analyses, quota, and subscription. One User maps to one Account in v1.
_Avoid_: Organization, workspace, team (not modeled in v1)

### Hiring work

**Job Posting**:
A role the Account is screening for. Lifecycle states are Active or Archived only.
_Avoid_: Requisition, opening, listing, Closed, Hired

**Job Description Version**:
An immutable snapshot of the job text used to generate or regenerate a rubric.

**Scoring Rubric Version**:
An immutable, HR-confirmed set of 3–6 weighted dimensions with 0–4 behavioral anchors. Analysis is only allowed against a confirmed version.
_Avoid_: Prompt, template, scorecard (unless referring to UI copy)

**Criterion**:
One scored dimension inside a Scoring Rubric Version, including weight and optional must-have semantics.

### Screening pipeline

**Batch**:
A unit of bulk upload and analysis for one Job Posting. An Account may have at most one in-progress Batch at a time.
_Avoid_: Job (ambiguous), queue, run (prefer Analysis Run for a single resume)

**Resume File**:
One uploaded PDF or DOCX belonging to a Job Posting, with content hash and a 90-day retention clock from first successful upload.
_Avoid_: Candidate document, CV (UI may say resume; domain term is Resume File)

**Analysis Run**:
One attempt to score a Resume File against a specific Scoring Rubric Version and Model Policy Version.

**Analysis Result**:
The durable output of a successful Analysis Run: dimension ratings, backend-computed total score, evidence quotes, unknowns, and uncertainty — never an auto-reject decision.
_Avoid_: Verdict, recommendation, shortlist decision

**Human Review**:
The HR decision state on a resume within a job: Unreviewed, Needs further review, Advance, or Do not proceed.
_Avoid_: AI decision, reject (as an automatic system action)

### Commercial

**Quota**:
Consumable resume-analysis credits (trial, monthly entitlement, or purchased top-up). Only a successful Analysis Result settles a reserved credit.
_Avoid_: Credits (unless UI copy), tokens

**Subscription**:
The Account’s paid Paddle plan that unlocks write access and monthly Quota after successful payment webhook.
_Avoid_: License, seat

**Notification**:
An in-product durable message about batch progress or failures. Not email.

### Platform

**Model Policy Version**:
An immutable bundle of model ids, prompts, schema, and safety rules used for scoring or rubric generation.

**Demo Workspace**:
Optional read-only synthetic jobs and results for empty Accounts. Not real candidates and does not consume Quota.
