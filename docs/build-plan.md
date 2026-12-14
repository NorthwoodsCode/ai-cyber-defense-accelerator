# Build plan — AI Cyber Defense Accelerator, demo edition

**Companion to:** `docs/build-spec.md` (specification v2.0, 2026-12-14). The spec wins on scope and acceptance criteria. This plan records how the spec will be built, the decisions that resolve its open points, and what was verified before any code was written.
**Plan date:** 2026-12-14 (revised the same day after an independent completeness review)
**Status:** M0 (pipeline) built on 2026-12-14; see §8 for the record. M1 next.
**Public-safe:** Fictional project. Names no employer, no individual other than the spec's author, no compensation figure.

---

## 1. Preflight: what was verified before planning

### 1.1 Every number in the spec was re-derived independently

Two separate derivations reproduced every stated figure from the rules in §7, §8, §9 and §11. No display constant is needed anywhere.

| Area | Checked | Result |
|---|---|---|
| §7.1 priority policy on the six seed findings | F01 P1/R2, F02 P1/R2, F03 P2/R3, F04 P3/R4, F05 P4/R5, F06 P2/R6 provisional with missing severity, exploitation, exposure | All match §8 |
| §13.1 D02 examples | high / unknown exposure / medium → P2 provisional; low / unknown exposure / medium → P3 provisional (R5 gives P4, floor lifts to P3) | Match |
| §9 state table | Counts after steps 1–8, dueAt Day 2 09:30, overdue only from E7 (Day 2 10:00), plan versions and approvals, planHistory length 1, 12 events, open work 4 | All match |
| §9 timings | Time to closure 29 h 15 min (Day 2 14:35 − Day 1 09:20); closed 5 h 05 min after dueAt (14:35 − 09:30) | Match |
| §7.3 guards along the tour | T1–T8 hold at every scripted command; T3 from `verification-failed` is what step 7 relies on | Hold |
| §11 capacity model | Conservative 144.0 h / $8,640 / net $1,240 / first year −$1,760; Base 378.0 h / $22,680 / $15,280 / $12,280; Optimistic 459.0 h / $27,540 / $20,140 / $17,140; break-even 123.3 h (2.4 h/week at 52 weeks), first year 173.3 h; negative example −50.4 h and −$10,424; Base 7.3 h/week and 18.2 % of 2,080 | All match |

**One discrepancy.** §9 says a full run is 17 presses. Seventeen presses (7 actions + 10 Next) reach the step 11 report view; the Finish press on step 11 is an eighteenth, which opens the finale card. See decision D-04.

### 1.2 Stack and versions (npm registry, 2026-12-14)

| Package | Version | Note |
|---|---|---|
| vite | 8.4.3 | Spec's "8.x" confirmed. Node ≥ 20.19 or ≥ 22.12. Bundles with Rolldown. |
| @vitejs/plugin-react | 6.3.1 | |
| react, react-dom | 19.3.1 | |
| react-router | 8.5.4 | Latest major is now 8, not 7. Node ≥ 22.22. `HashRouter`, `Routes`, `Route`, `Link`, `useParams`, `useSearchParams` compiled and built in a throwaway project. |
| lucide-react | 1.91.0 | Named imports only, so icons tree-shake. |
| typescript | 5.9.3 | TypeScript 7.0.2 is `latest` but is outside typescript-eslint's peer range (`>=4.8.4 <6.1.0`). Pin 5.9.x. |
| vitest | 5.1.2 | Node ≥ 22.12 or ≥ 24. Node environment only; no jsdom, because all unit tests are pure domain tests. |
| @playwright/test | 1.66.0 | Uses Chromium build 1259 (`npx playwright install chromium`). Can also drive system Chrome via `channel: 'chrome'`. |
| @axe-core/playwright | 4.14.1 | Node ≥ 22.12. |
| eslint / typescript-eslint | 10.17.0 / 8.76.0 | Flat config. |
| eslint-plugin-react-hooks / eslint-plugin-react-refresh / globals | 7.1.1 / 0.5.8 / 17.15.0 | |
| lighthouse | 13.8.0 | Dev-only, for the recorded scores. Node ≥ 22.19. |

**Node.** Node 20 reached end of life on 2026-04-30; Vitest 5, @axe-core/playwright 4.14 and react-router 8 refuse it. Node 26 has been the Active LTS since 2026-10-28, and every package above supports it. The spec's rule, "the active LTS supported by the installed Vite major", therefore resolves to **Node 26**, which this project pins (D-01). Installing under an older Node silently resolves react-router to 7.x, because npm skips versions whose engine range fails; that is why the major is pinned explicitly.

**Throwaway build results** (Vite 8.4.3, React 19.3.1, react-router 8.5.4, four lucide icons, `base: '/ai-cyber-defense-accelerator/'`, run under Node 24 and again under Node 26.15.0; re-measure at M0):

- One JS chunk, 84 KB gzipped. The 200 KB budget has wide headroom.
- `dist/index.html` contains no inline `<script>` and no `<style>`. The §5 CSP needs no loosening.
- Vite rewrites `href`, `src` and Open Graph `content` paths to the base path. Unfurlers still need absolute URLs (D-12).
- The full dev toolchain (Vite, Vitest 5, Playwright 1.66, axe, ESLint 10, typescript-eslint 8 with TypeScript 5.9, Lighthouse 13.8) installs with no peer conflicts under Node 26. Vitest runs in the node environment without jsdom. Playwright launches its Chromium 160.

### 1.3 GitHub Actions and Pages

The Vite static-deploy guide's GitHub Pages recipe pins every action by commit SHA. Latest releases and SHAs on 2026-12-14, re-verified independently against the GitHub API:

| Action | Tag | Commit SHA |
|---|---|---|
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (guide still shows v7.1.0 `949feb2413d6458794dcd2491c4babbbce0c15c1`) |
| actions/configure-pages | v6.0.0 | `45bfe0192ca1faeb007ade9deae92b16b8254a0d` |
| actions/upload-pages-artifact | v5.0.0 | `fc324d3547104276b827a68afc52ff2a11cc49c9` |
| actions/deploy-pages | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |

Re-resolve these with `gh api repos/actions/<name>/git/ref/tags/<tag>` at M0 before committing (dereference once more if the object type is `tag`).

The guide's recipe uses `node-version: lts/*` and has no test gate before deploy. This project uses `node-version-file: .nvmrc` and gates deploy on the full check job (D-15).

### 1.4 Cited sources S1–S7

All eight URLs returned HTTP 200 on 2026-12-14. S1, S3, S4, S5, S6 and S7 match the spec's summaries. S2 matches on the three tiers, the application requirement and the internal-use default; the exact "approval not guaranteed" and "retention is a condition of enrollment" phrasing was not located by keyword and must be re-read by a person before the readiness data is written (D-25). S3 additionally mentions key rotation at least every 7 days and a workspace user cap, which the readiness screen may summarize or omit.

---

## 2. Decisions that resolve open points in the spec

Each decision is a documented reading of the spec, not a scope change. Where a decision changes spec wording, §6 of this plan lists the amendment for the owner to apply.

| ID | Decision |
|---|---|
| D-01 | **Node 26** (Active LTS) pinned: `.nvmrc` = `26`, `package.json` `engines.node` = `>=26 <27`, `.npmrc` `engine-strict=true`, CI `node-version-file: .nvmrc`. Local setup: `nvm install 26 && nvm use`. This is the spec's own rule applied; no deviation. |
| D-02 | Versions as in §1.2, locked by `package-lock.json` generated under Node 26. Runtime dependencies are exactly `react`, `react-dom`, `react-router` (^8), `lucide-react`. |
| D-03 | GitHub repository named exactly `ai-cyber-defense-accelerator` (lowercase), public. Default branch `main`; the local branch is renamed to `main` before the first push. Workflows name `main` explicitly. The local folder name is irrelevant to Pages. |
| D-04 | Press count: 17 presses reach step 11; Finish is the 18th and opens the finale card. E01 presses the primary button until the finale card appears, waiting on `data-tour-settled` between presses, and never hardcodes a count. D05 asserts 18 from the script. |
| D-05 | Guard evaluation order for T4, T5, T7, T8: separation-of-duties (actor is the plan author) is checked before role, so Jordan sees `Jordan wrote this plan and cannot approve it`. `guardReasons(state, cmd)` returns every failing reason; `apply` returns the first. D04 asserts the exact strings. |
| D-06 | `Command = { type, actorId, caseId: string \| null, payload, at?: string }`. `apply` uses `cmd.at ?? clock + 30 min`, rejects `at < clock` with `Event time precedes scenario clock`, and emits `DomainEvent = Command & { seq }`. `replay(seed, events)` folds `apply` over events with `at` forced. `ADVANCE_CLOCK` emits an event at clock + 1 day. T10's "Explore only" is enforced in the store, because mode is not domain state. |
| D-07 | On load, a valid `?tour=N` (integer 1–11) wins over a sessionStorage restore and discards it. Any other value is ignored and normal restore applies. Read once in the store initializer, not in an effect. |
| D-08 | **Rail lock.** The tour rail is locked (buttons disabled, keys ignored) while a step's commands run. **Keyboard.** The global handler ignores events whose target is an input, textarea, select, slider, contenteditable element or an open dialog; `→`, `←` and `Esc` work everywhere else, including when focus rests on a button after a click. When the focused element is a button, `Space` is left to the native click and the global `Space` handler stands down, so nothing fires twice. **Persistence.** In Explore mode the session is written after every applied event, persona change and value change. In Guided mode it is written at step boundaries, and a restore truncates to the last complete step. |
| D-09 | `decide(finding, asset)` is a pure selector used by the queue and the KPI cards. `OPEN_CASE` stores a snapshot in `case.decision`; D01 asserts the snapshot equals `decide()` for every seed case. `lane` is set at `OPEN_CASE` from the asset. Queue order: priority, then finding ID. |
| D-10 | `REJECT_PLAN` keeps the rejected plan as `plan`; the resubmission must differ in action or expected evidence after trimming. Attempt number = `attempts.length + 1` per case. An unmatched fixture key returns `passed`. A second `ASSIGN` is rejected by status. |
| D-11 | CSP exactly as §5, injected only into the production build by a ten-line Vite plugin (`transformIndexHtml`, `apply: 'build'`). Data files are statically imported. All browser tests run against `vite preview`. E01 also fails on any `securitypolicyviolation` event or console error. No `<form>` submission; every button is `type="button"`. |
| D-12 | `index.html` carries `og:title`, `og:description` and an absolute `og:url` from M0. `og:image` and `twitter:image` (absolute URLs under the site, `twitter:card` `summary_large_image`) are added at M4 together with the real screenshot, so no stage ever advertises an image that does not exist. CI greps `dist/index.html` for the absolute image URL once it is present. |
| D-13 | "Survive dead Wi-Fi" means after the page has loaded; a reload while offline is unsupported because §2.2 cuts the service worker. E03 goes offline after load and asserts zero `requestfailed` events through step 11. E01 asserts every request's origin equals the site origin, ignoring `data:` and `blob:`. |
| D-14 | `Reset demo`, `Start guided demo` and a deep link reset events, mode and `valueInputs` (to Base). `Start guided demo` asks for confirmation first when Explore-mode events exist, as §4.3 says. The readiness example toggle is view state, never persisted; the report always shows `Not assessed`. Confirmations use an in-app `<dialog>`, not `window.confirm`. |
| D-15 | `ci.yml` runs on `pull_request` and on `push` to any branch: lint, typecheck, unit, build, size, e2e. `deploy.yml` runs on push to `main` and manual dispatch with a `check` job (the same steps) and a `deploy` job with `needs: check`. Both pin actions by SHA with the tag in a comment. `.github/dependabot.yml` covers the `github-actions` ecosystem only, monthly; npm updates are manual so the TypeScript and react-router pins hold. |
| D-16 | Measurement methods: JS budget = sum of `gzip -9` over `dist/assets/*.js`, asserted by `npm run size`. Lighthouse via `npm run lighthouse` (devDependency `lighthouse`, Chrome, `--preset=desktop`, against `vite preview`); README records score, date, Lighthouse version and URL. `og-image.png` via `npm run og`, a Playwright script at 1200×630. None of these run in CI except `size`. |
| D-17 | Tests added beyond the spec: E05 print (nav and rail hidden, banner footer present, one page in Chromium), E06 no horizontal scroll on every route at the three layout targets, a keyboard pass inside E01 (`→`, `←`, `Esc` after a mouse click on the primary button), D04 rows for double `ASSIGN` and out-of-order time, D07 rows for Explore-mode persistence and Guided-mode truncation. |
| D-18 | `metrics.ts` exposes `timeToClosure(case, events)` and `closedAfterDue(case)` so step 8's narration figures are derived, and the §9 "5 h 05 min" expectation has a tested function. |
| D-19 | The "no calendar dates" rule applies to scenario time only. Source review dates and provider deadlines are shown as calendar dates. |
| D-20 | Unknown case IDs and unknown routes render an empty state that says what to do next and links to the overview. |
| D-21 | At M0 the spec is copied to `docs/build-spec.md` unchanged; the root copy is removed in the same commit (owner to confirm). |
| D-22 | `src/domain/session.ts` holds a pure `restoreSession(raw, seed)` that parses the `acda.v2` payload, checks `schema === 2`, replays events through `apply`, truncates a Guided-mode session to its last complete step, and returns either the restored session or the seed plus the notice `Saved demo state could not be restored. Starting from the beginning.` D07 tests this module in M1; the store only calls it. One file added to the §5 tree. |
| D-23 | M2 builds the **Guided-mode shell**: deep-link entry into step N's before state, the `Guided` mode indicator, disabled action controls with the hint `Guided demo is driving. Exit tour to explore.`, and an `Exit tour` control. That makes E02 achievable at the M2 gate as the spec requires. The full rail, step runner, Back, dots and finale arrive in M3. |
| D-24 | Browser test files: `e2e/tour.spec.ts` holds E01 (with the keyboard pass), E03, E05 and E06; `e2e/guards.spec.ts` holds E02 and E04 plus a `openCaseByHand(page)` helper that performs E1–E3 in Explore mode so the case route exists for axe before the tour runner is built. |
| D-25 | S1–S4 are re-read by a person at the start of M1, before `readiness.json` and the About vendor table are written. The data file records `reviewedOn`; the screens render it. |
| D-26 | The site is public from the M0 deploy on. The M0 placeholder shows the banner and `Demo under construction`. Until the M4 live verification, the README says the demo "will be published at" the target URL, never that it is live. |
| D-27 | **Overview dashboard standard** (owner request, 2026-12-14). The overview route is the showcase dashboard and must impress on first open: a KPI row with count-up motion and status chips; the pipeline strip as a hand-built SVG flow with live stage counts; a priority distribution chart; a scenario-time activity timeline; readiness and capacity teasers with small inline visuals. All values come from tested selectors in `metrics.ts` and `value.ts`. It stays inside §4.5 (light theme, slate neutrals, one accent, icon + text + color on every chip, motion 150–250 ms and off under reduced motion) and §5 (no chart library: SVG and CSS only). Every chart has a text equivalent for screen readers and for the print stylesheet. Built in M2, with a dedicated visual pass and the three layout targets checked. |

---

## 3. Milestones

One milestone per session, in order. A milestone is done only when its gate passes in that session. Every local command runs after `nvm use` in the repo root.

### M0 — Pipeline first (session 1)

**Owner approvals needed, in order:** create the public repository `ai-cyber-defense-accelerator`; rename the local branch to `main`; first push; set Pages source to GitHub Actions; restrict the `github-pages` environment to `main`.

1. Scaffold by hand, not with `create-vite`, so nothing has to be deleted: `package.json`, `vite.config.ts` (base constant, React plugin, CSP build plugin), `tsconfig.json` (strict, `moduleResolution: bundler`, `noUncheckedIndexedAccess`), `eslint.config.js`, `index.html` (title, description, `og:title`, `og:description`, `og:url`, favicon link, banner placeholder), `public/favicon.svg`, `src/main.tsx`, `src/app/App.tsx` with the banner, the status strip shell and the `Demo under construction` line, `src/app/routes.tsx` stub, `src/app/styles/`.
2. Repository files: `.nvmrc` (`26`), `.npmrc`, `.gitignore`, `LICENSE` (MIT), `SECURITY.md`, `CLAUDE.md` (spec Appendix A plus "run `nvm use` first"), `README.md` stub per D-26, `docs/build-spec.md`, this plan.
3. Scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `size`, `lighthouse`. The `og` script and its file are added in M4, when the image is first produced, so no unused file sits in the tree before then.
4. `tests/config.test.ts`: the base constant equals `/ai-cyber-defense-accelerator/` and the CSP string contains each §5 directive. This keeps `npm test` meaningful and green before M1.
5. `playwright.config.ts` with the three viewport projects, `webServer` running `npm run build && npm run preview`, `baseURL` ending in the base path with a trailing slash, `reducedMotion: 'reduce'` on all but one project. `e2e/smoke.spec.ts`: the banner is visible (deleted at M3 once E01 covers it).
6. `.github/workflows/ci.yml`, `deploy.yml`, `.github/dependabot.yml` per D-15.
7. Private sweep: `gitleaks detect` plus a grep for the owner's private word list kept outside the repository. Then one commit.
8. Push, enable Pages, watch the deploy, open the URL.

**Gate:** the deployed URL opens and shows the banner. `npm run lint`, `typecheck`, `test`, `build`, `size` and `test:e2e` are green locally and in CI.

### M1 — Domain (session 2)

0. Re-read S1–S4 (D-25) and record `reviewedOn`.

Tests first, from the numbers in spec §7–§9 and §11:

| Test file | Spec ID | Covers |
|---|---|---|
| `tests/seed.test.ts` | D01 | 6 findings, 5 assets, 1 suggestion, priorities per §8, decision snapshots equal `decide()` |
| `tests/priority.test.ts` | D02 | R1–R6, elevated with unknowns, provisional, P3 floor, both D02 examples |
| `tests/dedupe.test.ts` | D03 | Confirm → 5 actionable, reject → 6, open case with undecided suggestion rejected |
| `tests/workflow.test.ts` | D04 | T1–T10 success paths; rejections leave state and event count unchanged; exact reason strings; double ASSIGN; out-of-order time |
| `tests/tour.test.ts` | D05 | Replaying the script yields the §9 table after every step, including timings and press count 18 |
| `tests/value.test.ts` | D06 | Three presets, negative example, disabled row, zero volume, break-even |
| `tests/session.test.ts` | D07 | Corrupt JSON, wrong schema, rejected event → seed with notice; Explore session restored whole; Guided session truncated to the last complete step |
| `tests/boundary.test.ts` | — | No file under `src/domain/` imports from `react`, `react-dom`, `react-router` or references `window`/`document` |

Then implement `src/domain/`: `types.ts`, `seed.ts`, `priority.ts`, `dedupe.ts`, `workflow.ts` (`apply`, `replay`, `guardReasons`), `clock.ts` (`formatScenarioTime`, `addMinutes`, `addDays`, `isOverdue`), `metrics.ts`, `value.ts`, `tour.ts` (script with per-step route, after-route, narration, button label, pulse target; `stateBeforeStep`, `stateAfterStep`), `session.ts`. Data in `src/data/scenario.json`, `readiness.json` (with `reviewedOn`, each summary ≤ 25 words, each item with a source ID), `verification-fixtures.json`.

**Gate:** D01–D07 and the boundary test pass; lint and typecheck green. No UI work.

### M2 — Screens in Explore mode, plus the Guided-mode shell (session 3; may need a second session)

**Store and frame**

1. `src/app/store.tsx`: `useReducer` over `{ events, mode, tourStep, actingPersonaId, valueInputs }`, derived `state = replay(seed, events)` memoized, `restoreSession` on init, deep-link precedence (D-07), persistence rules (D-08), reset (D-14), discard notice.
2. Global frame per §4.1: banner on every screen; status strip fed from `clock.ts` (`Day N · HH:MM`), mode, acting persona, `Reset demo` with `<dialog>` confirmation; sidebar at ≥ 1024 px and bottom tab bar below; persona switcher with the caption `Role simulation, not access control`; `+1 day`.
3. Guided-mode shell (D-23).

**Components:** severity, priority and status chips (icon + text + color), KPI card with count-up, pipeline strip, event timeline, table that becomes cards below 640 px, confirm dialog, empty state with next action, source link with review date.

**Per-route content checklist** (each item is required by §4.2, §7.1, §10, §11 or §12):

| Route | Must show |
|---|---|
| `#/` | **The dashboard (D-27).** Four KPI cards (actionable, awaiting approval, verified fixes, overdue) with count-up; pipeline strip observed → actionable → owned → approved → verified as an SVG flow with live counts; priority distribution chart; priority queue ordered per D-09; recent activity as a scenario-time timeline; readiness and capacity teasers with inline visuals; `Start guided demo` as the primary action. Text equivalents for every visual. |
| `#/findings` | Six observations from two sources with source labels `AI code review (simulated)` and `Vulnerability scanner (simulated)`; source and priority filter chips; duplicate suggestion with confirm / reject and the shared key shown; `Open case` with the guard reason when blocked (including "a duplicate suggestion is undecided") |
| `#/cases/:id` | Asset and business context; source severity beside operational priority; rule ID, plain-language reason, missing context, and one sentence on what would change the decision; owner and due date; plan versions with history; approval bound to a version; `RECORD_REMEDIATION` labeled `Simulated — no external action performed`; verification attempts with expected vs observed and `provenance: simulated`; event timeline with the note that it is a browser-side log, not a tamper-proof audit trail; empty state for unknown IDs |
| `#/readiness` | Two-routes header; CVP-01..09 with source link and review date; INT-01..06 with CSF tags; all statuses `Not assessed`; `Show fictional example` toggle; footer `Requirements change. Re-read the sources before acting on this list.`; no percentage, no green approved state |
| `#/value` | Sliders with numeric steppers within the §11 ranges; per-row enable toggles; three presets; hours/year, hours/week, share of 2,080, value, recurring, net, first year, break-even; negative results shown unclipped; `Reset assumptions`; the fixed caption |
| `#/report` | The six §12.1 sections derived from state; `Print` button; print stylesheet hides navigation and rail and keeps the banner as a footer line |
| `#/about` | Real / simulated / proposed table; vendor-vs-layer table limited to S4 statements; "configure what already exists" sentence; pilot path; architecture diagram; §3 limitations; S1–S7 with review date; repository link |

**Accessibility from the start:** `lang`, one `h1` per route, `main` landmark, labels on sliders and inputs, visible focus ring, heading order, text never conveyed by color alone.

**Gate:** E02 passes (deep link to step 5, `Exit tour`, act as Jordan, `Approve` disabled with the reason visible). Every control in §7.3 works by hand as each persona, every rejection shows its reason, and axe reports no serious or critical issue on any route, with the case route reached through `openCaseByHand`.

### M3 — Tour and polish (session 4)

1. Tour rail (side panel ≥ 1024 px, bottom sheet below): `N / 11`, title, narration, acting persona, `Back`, one primary button with the step's label from `tour.ts`, step dots, `Exit tour` (keeps state, switches to Explore), `Return to step` when the viewer navigates away.
2. Step runner: before state → commands through `apply` 500 ms apart (instant under reduced motion) → after-route; the relevant control pulses (target from `tour.ts`); `data-tour-settled`; rail locked while running (D-08); a rejected scripted command shows its reason and stops, never faking state.
3. `Start guided demo` with confirmation when Explore events exist; deep links `?tour=N`; Back and dot replay via `stateBeforeStep`; keyboard handling per D-08; finale card with `Explore freely`, `Restart`, `View source`.
4. Motion within 150–250 ms, all off under `prefers-reduced-motion`. Responsive pass at 390×844, 820×1180, 1440×900.
5. Browser tests E01 (with the keyboard pass), E03, E04 on all routes, E05, E06; E01 captures the three screenshots into `docs/screenshots/`. Remove `e2e/smoke.spec.ts`.

**Gate:** E01–E06 pass locally and in CI; screenshots committed.

### M4 — Showcase (session 5)

1. README in the §15 order with real screenshot, Mermaid architecture diagram, CI badge, test counts, recorded Lighthouse scores, deep links to steps 6 and 8, three-command local run, limitations (including the offline-reload limit), license.
2. `og-image.png` from `npm run og`; add `og:image`, `twitter:image` and `twitter:card` (D-12) and verify them in the built HTML.
3. `SECURITY.md` final text; `LICENSE` confirmed.
4. Lighthouse run and recorded with method (D-16). Bundle size recorded.
5. Owner verification on the live URL from a phone and a laptop: full tour to step 11 and the finale. Only then does the README say the site is live.

**Gate:** tour completed on the live URL on two devices by the owner.

### Stretch S1–S5

Only after M4 is verified live, in order, each with its own test. S1 (what-if explorer) reuses `decide()` without mutating state. S3 (autoplay) reuses the step runner with a 6 s timer.

---

## 4. Test harness details

- **Vitest:** `environment: 'node'`, `include: ['tests/**/*.test.ts']`. No DOM library.
- **Playwright:** projects `desktop` 1440×900, `tablet` 820×1180, `mobile` 390×844, all Chromium, `reducedMotion: 'reduce'`; one extra `desktop-motion` project with motion on and a 20 s test timeout for the paced tour. `webServer` builds then previews so the CSP is active. Always navigate with `page.goto('./#/...')` against a `baseURL` that ends in the base path and a trailing slash; a leading slash would drop the base.
- **Shared helpers:** `runTour(page)` presses the primary button until the finale card appears, waiting on `data-tour-settled`; `watchNetwork(page)` records request origins, `requestfailed` events, `securitypolicyviolation` events and console errors; `openCaseByHand(page)` performs the duplicate confirmation, case opening and assignment as Avery in Explore mode.
- **Axe:** `AxeBuilder` with tags `wcag2a`, `wcag2aa` on all seven routes; fail on impact `serious` or `critical`.
- **CI:** `npx playwright install --with-deps chromium` before `test:e2e`. Upload the Playwright report as an artifact on failure.

---

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| A command runs under an older Node and installs or tests the wrong versions | `.nvmrc`, `engine-strict`, `engines`, CI pin; CLAUDE.md says to run `nvm use` first |
| Repository created with capital letters or a different name, breaking every asset path | Create as lowercase; CI asserts the Vite base equals `/${GITHUB_REPOSITORY#*/}/` |
| A red commit on `main` gets deployed | `deploy` job `needs: check` |
| Spec's `17 presses` becomes a hardcoded test count | E01 loops to the finale card; D05 asserts 18 from the script |
| E02's reason text depends on guard order | D-05 fixes the order; D04 asserts the string |
| E02 cannot pass at M2 because the tour is M3 | D-23 builds the Guided-mode shell in M2 |
| Partial tour step or lost Explore work on refresh | D-08 persistence rules; D07 covers both modes |
| Arrow keys stop working after a mouse click on the primary button | D-08 exempts buttons from the ignore list; keyboard pass in E01 |
| Axe flags contrast mid-animation | E04 runs with reduced motion |
| Provider documentation changes or S2 wording differs | Re-read S1–S4 at the start of M1 (D-25); screens show the review date; footer says to re-read |
| `og:image` unfurls blank or points at a missing file | Added only at M4 with an absolute URL (D-12), checked in CI |
| Lighthouse or og-image generation cannot run in a restricted shell | Both are owner-runnable npm scripts with a documented method; scores are recorded only after a real run |
| Automated dependency bumps break the TypeScript or react-router pins | Dependabot limited to GitHub Actions; npm updates manual (D-15) |
| Something sensitive reaches a public Pages site | gitleaks plus private word-list grep before every push, including on this plan; fictional data only |

---

## 6. Proposed spec amendments (for the owner to apply as v2.1)

1. §4.3 / §9: "A full run is 18 presses: 7 actions, 10 Next advances and 1 Finish. Seventeen presses reach step 11."
2. §5 Node: name the major: "Node 26 (Active LTS since 2026-10-28), pinned in `.nvmrc` and CI." Record that Vitest 5, axe 4.14 and react-router 8 refuse Node 20.
3. §5 Stack: "react-router 8.x" and "TypeScript 5.9.x (typescript-eslint 8 does not support TypeScript 7)". Add `src/domain/session.ts` and `.github/dependabot.yml` to the file tree.
4. §6: add the `Command` type and the `at` rule from D-06.
5. §7.3: state the guard evaluation order (D-05), the reject behaviour (D-10), attempt numbering (D-10), lane set at `OPEN_CASE` (D-09).
6. §4.3: deep link precedence over session restore and valid range (D-07); rail lock while a step runs and the keyboard exemption list (D-08); Explore-mode persistence after every change (D-08).
7. §1 / success criterion 3: "works after first load with the network disconnected; a reload while offline is not supported."
8. §13.1: E01 also asserts no CSP violation, no console error, and a keyboard pass; add E05 print and E06 overflow; D07 covers both persistence modes.
9. §13.2: define the budget measurement (sum of gzipped `dist/assets/*.js`) and the Lighthouse method.
10. §14: `deploy` job depends on the check job; `ci.yml` on pull requests and pushes; Open Graph image URLs are absolute and added at M4.
11. §16: M2 includes the Guided-mode shell so that E02 is reachable at its gate (D-23).
12. §17: the S1–S4 re-read happens at the start of M1, before the readiness data is written (D-25).

---

## 7. Session protocol

1. Start: `nvm use`, read `CLAUDE.md`, `docs/build-spec.md`, this plan, and the previous session's summary.
2. Plan the milestone's tasks, write tests first where the milestone has domain logic, implement, run the gate.
3. Never push, create repositories, or change repository settings without the owner's explicit approval in that session.
4. Before any push: `gitleaks detect` and the private word-list grep. Small, descriptive commits.
5. Finish with the §18.8 summary: built and tested, simulated, skipped, exact commands and results. A test that did not run is reported as not run.

---

## 8. Milestone record

### M0 — Pipeline first (2026-12-14) — gate passed

**Built.** Hand scaffold (no `create-vite`): `package.json`, `vite.config.ts` with the base constant and the production-only CSP plugin, strict `tsconfig.json`, `eslint.config.js` with the domain import boundary rule, `index.html` with title, description, Open Graph title/description/url and favicon, `public/favicon.svg`, `src/main.tsx`, `src/app/App.tsx` (banner, masthead, footer), `src/app/routes.tsx`, `src/app/Placeholder.tsx`, `src/app/site.ts`, `src/app/styles/global.css`; `.nvmrc` (26), `.npmrc`, `.gitignore`, `LICENSE`, `SECURITY.md`, `CLAUDE.md`, `README.md`, `docs/build-spec.md` (moved from the root, D-21), this plan; `tests/config.test.ts` (3 tests), `e2e/smoke.spec.ts`, `playwright.config.ts`, `scripts/size.mjs`; `.github/workflows/ci.yml`, `deploy.yml`, `.github/dependabot.yml`.

**Versions locked** (`package-lock.json`, generated under Node 26.15.0): react 19.3.1, react-dom 19.3.1, react-router 8.5.4, lucide-react 1.91.0; vite 8.4.3, @vitejs/plugin-react 6.3.1, typescript 5.9.3, vitest 5.1.2, @playwright/test 1.66.0, eslint 10.17.0, @eslint/js 10.0.1, typescript-eslint 8.76.0, eslint-plugin-react-hooks 7.1.1, eslint-plugin-react-refresh 0.5.8, globals 17.15.0, lighthouse 13.8.0, @types/node 26.6.12, @types/react 19.3.4, @types/react-dom 19.3.0.

**Commands run and results (local, Node 26.15.0).** `npm run lint` clean. `npm run typecheck` clean. `npm test` 3 passed. `npm run build` one JS chunk 263.31 kB raw. `npm run size` 81.3 KB gzipped, limit 200 KB. `npm run test:e2e` 4 passed (desktop, tablet, mobile, desktop-motion): banner text, h1, CSP meta equal to spec §5, zero CSP violations, zero cross-origin requests, zero failed requests, zero console errors. `gitleaks detect --no-git` no leaks. Private-term grep over the staged files: no hits.

**Independent review before the push.** One reviewer confirmed every action SHA against the GitHub API, the production-only CSP, the exact runtime dependency list, and public safety; it asked for two fixes (the `og` script deferred to M4, README claims softened) which were applied before the commit.

**Public steps (owner-approved).** Repository `NorthwoodsCode/ai-cyber-defense-accelerator` created public with the description and homepage set; Pages source set to GitHub Actions through the API; private vulnerability reporting enabled because `SECURITY.md` points to it; `main` pushed (commit `4b277b9`).

**CI on GitHub.** Run 49388698201 (CI, push): success. Run 49388698195 (Deploy): the gate job passed in 42 s; the first deploy attempt was rejected because the `github-pages` environment had been created with a branch policy for `master`. Fix: added a branch policy for `main`, deleted the `master` policy, re-ran the failed job: success. The environment now allows `main` only.

**Live verification.** `https://northwoodscode.github.io/ai-cyber-defense-accelerator/` returned HTTP 200 and, loaded in Chromium through Playwright: banner text present, h1 present, `Demo under construction` visible, CSP meta equal to spec §5, no cross-origin requests, no failed requests, no console errors. `favicon.svg` and a hash route both return 200.

**Deviations and notes.** `og` script deferred to M4 (no unused file). `@axe-core/playwright` deferred to M3. The deploy and CI workflows each run the full gate, so a push to `main` runs it twice; accepted for now. Lighthouse not yet run (M4).

**Not done.** Nothing from the M0 list. M1 is next: tests first for D01–D07, then `src/domain/`.
