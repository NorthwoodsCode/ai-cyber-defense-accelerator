# AI Cyber Defense Accelerator — demo edition

Static showcase for GitHub Pages. Spec: docs/build-spec.md. The spec wins over this file's brevity.

## Hard rules
- Fictional data only. Never add a real organization, person, system, salary or secret.
- No network calls from the simulation. The public site permits one optional Umami pageview per load to https://gateway.umami.is/api/send. No model call, scanner or enterprise connector.
- Build only spec §2.1. Items in §2.2 are out of scope; ask before adding any.
- Label everything simulated as simulated.
- No dangerouslySetInnerHTML, eval, lazy routes or dynamic imports.

## Architecture
- State is event-sourced: state = replay(seed, events). All changes go through apply(state, command).
- src/domain/ imports nothing from React or the DOM.
- Numbers on screen come from selectors in src/domain/metrics.ts and value.ts. No display constants.
- Scenario time renders from UTC as "Day N · HH:MM".

## Commands
- npm run dev | build | preview
- npm run lint | typecheck | test | test:e2e

## Working agreement
- One milestone (spec §16) per session. Tests before domain code.
- Done means the milestone's gate passes in this session. Never report a test as passed unless it ran.
- Small commits with descriptive messages. No push or settings change without the owner's approval.

## Owner additions (2026-12-14)
- Node 26 is pinned in `.nvmrc`. Run `nvm use` before any command; CI reads the same file.
- docs/build-plan.md records the decisions (D-01 onward) that resolve the spec's open points. Follow them; amend the plan, with a reason, rather than diverging silently.
- The overview route is the showcase dashboard. Visuals are hand-built SVG and CSS within spec §4.5; no chart library (spec §5). Every value on it comes from a tested selector.
- Site constants (base path, URL, CSP, banner text) live in src/app/site.ts and are tested in tests/config.test.ts.
