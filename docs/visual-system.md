# Visual System — Quiet Intelligence

Professional, restrained, evidence-first. ReviewStack is a review workbench — not an “AI hiring oracle.”

## Brand voice (UI)

Prefer: Review, Evidence, Needs attention, Advance, Do not proceed  
Avoid: Best candidate, auto-reject, magic match, robot mascots, purple AI gradients

## Theme

- Light theme only (v1)
- Ink (deep cool gray) + low-saturation teal accent
- Canvas `#F5F7F8`, surface white, borders hairline gray
- Single UI sans: **IBM Plex Sans** (Figma baseline); tabular numerals for scores
- Mixed density: airy nav/detail, compact candidate table

## Components

- Flat workspace; thin borders; shadow only on overlays / detail panel
- Scores: neutral ink numerals + thin meter — **no** red/yellow/green quality lamps or big gauges
- Uncertainty: evidence complete / partial / limited + missing items — **no** uncalibrated confidence %
- Color encodes system state, unknown, and warnings — not candidate “goodness”

## Motion & a11y

- Motion for panel, progress, sort, Undo only; honor `prefers-reduced-motion`
- WCAG 2.2 AA: focus rings, SR labels, contrast, non-color cues

## AI accountability layers

1. First-analysis confirmation  
2. Short result-page notice  
3. Expandable model/rubric/version details  
4. Extra NYC warning when applicable  

## Figma tokens

Local variables in file [ReviewStack — Overview](https://www.figma.com/design/DEWGrXmUzcf46rmPmrp3dS): Color, Spacing, Radius + text styles. Reuse when extending screens.
