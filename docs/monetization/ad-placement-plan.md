# FreeToolBox Ad Placement Plan

## Current state

All ad inventory is represented by layout-only placeholders. No advertising scripts, tracking pixels, cookies, or network requests are loaded. Monetag remains disabled.

## Reserved placements

| Placement | Pages | Reserved size | Rationale |
| --- | --- | --- | --- |
| Top leaderboard | All pages, below navigation | 970 × 90 desktop; compact responsive height on mobile | Predictable inventory without covering navigation or content |
| Homepage in-content | Homepage, between hero and tools | Full content width, 100 px high | Visible inventory after the value proposition, before the tool directory |

The placeholder is intentionally neutral and labelled. It must never imitate a real ad or look like a clickable control.

## Monetag activation gates

1. Complete public-facing legal and privacy review.
2. Confirm the publisher account, approved site, allowed ad formats, and traffic rules with Monetag.
3. Select placements that comply with Monetag policies and applicable law.
4. Add provider scripts through the shared ad component only; never scatter provider snippets across pages.
5. Keep a feature flag defaulting to off, and verify that disabling ads removes provider requests.
6. Test layout shift, mobile behavior, consent requirements, page speed, and accidental-click risk before release.

Do not add auto-redirect, pop-under, forced notification, or deceptive ad formats. Do not place ads beside upload/download controls in a way that could cause accidental clicks.
