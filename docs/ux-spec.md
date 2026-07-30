# UX Spec

Desktop-first HR workspace. Visual system: [visual-system.md](./visual-system.md). Overview reference: Figma `ReviewStack / Overview`.

## Information architecture

**Global sidebar:** Overview · Jobs · Activity · (bottom) Billing · Settings  

**Job tabs:** Candidates · Rubric · Activity · Settings  

Below ~1100px width: show desktop-preferred notice; keep limited auth, batch progress, billing access.

## Overview

Action-oriented home — not vanity charts:

- Needs your attention
- In-progress batch + unreviewed / failed / active-job counts
- Recent jobs compact table
- Analyses remaining + Create job CTA

## First-job vs later flow

1. Job basics + JD → confirm extracted text → AI rubric draft → HR confirm → upload → analyze  
2. Later jobs: same steps, compressed chrome (not a multi-day wizard)

## Rubric editor

- Structured cards: name, description, weight, must-have, AI rationale
- Show remaining/over weight; “redistribute evenly”; never silently rewrite other weights
- Autosave draft; **Confirm** creates immutable Scoring Rubric Version
- Regenerate: show diff before apply

## Upload

- Staged queue before start; resolve Quota shortfall first
- Per-file: format, duplicate, pages, errors with remove/replace/retry
- Aggregate progress + expandable per-file; cancel keeps successes

## Candidates

- Compact table + resizable detail panel; 50 rows/page
- Columns priority: name/filename, Human Review, total, must-have signal, strengths/concerns counts
- Filters: search, status, score range, must-have, concerns
- Detail: analysis-first; evidence opens extracted-text context with highlight; original file separate
- Keyboard: safe nav, open evidence, chorded status changes — no single-key reject
- Undo for single status changes; bulk only Needs further review / Unreviewed
- Anonymous mode: Candidate 001; temporary reveal

## CSV

Export all / current filter / selection; default latest Analysis Result; include dimensions, evidence summary, Human Review.

## Destructive actions

- Graduated confirmations; type job/batch name for large deletes
- Account delete: re-auth / strong confirm, list cascade, Paddle cancel guidance

## Feedback

- Top-bar batch capsule + notification bell
- Toast on complete/fail
- Errors stay on the file row with actionable recovery
