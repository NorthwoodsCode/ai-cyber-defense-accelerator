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
| D-28 | **OPEN_CASE event carries the new case ID.** The command's `caseId` is null (no case exists yet); the emitted event's `caseId` is the new `C-NNN`, so the case timeline and `timeToClosure` find it without scanning payloads. This is the one place `DomainEvent` is not exactly `Command & { seq }`. |
| D-29 | **Reason text format** (M1). Status mismatch: `C-001 is awaiting approval and cannot be assigned` (`needs-review` reads `C-001 needs review and …`, `verification-failed` reads `C-001 failed verification and …`). Role: `Only a coordinator can open a case`, `Only a reviewer can approve a plan`, `Only an engineer can own a case`. Owner: `Only the case owner, Jordan, can submit a plan`. Separation of duties: `Jordan wrote this plan and cannot approve it` / `reject it` / `verify it` / `close it`. Every string is pinned in `tests/workflow.test.ts`; the UI prints them as they are. |
| D-30 | **Guided-session restore** (M1, refines D-08 and D-22). The saved events must equal, event by event, a prefix of the canonical scripted log (`applyAll(seed, scriptedCommands(11)).events`). The saved `tourStep` is kept when every step before it is complete, otherwise the step becomes the first incomplete one. Events past the current step's boundary (a partial step) are dropped. An Explore session ignores a stray `tourStep`. Stored `seq` values must run 1..n in both modes. Anything else is corrupt: seed plus the notice. Going Back in the tour already truncates the live log to steps 1..N−1 (§4.3), so a saved `tourStep` below the completed steps restores to that step's before state by design. |
| D-31 | **Readiness data** (M1). `src/domain/readiness.ts` is a typed accessor over `src/data/readiness.json` (one file added to the §5 tree). Each requirement carries an `exampleStatus` used only behind the `Show fictional example` toggle; the real status is always `not-assessed`. After the 2026-12-14 re-read of S1–S4, CVP-01 reads "Applicant verified and approved through the Verification Portal for described defensive security work; matching a tier does not guarantee approval" and CVP-08 reads "Data retention required for everyone enrolled in the program" (the source says required, not accepted). `reviewedOn` is `2026-12-14`. |
| D-32 | **Pulse targets** (M1). The tour pulses the control whose `data-pulse` equals the step's `pulseTarget`: `confirm-duplicate` (step 2), `open-case` (3), `submit-plan` (4, 7), `approve-plan` (5), `record-remediation` (6, 8). Steps without commands have none. |
| D-33 | **Acting persona per step** is the actor of the step's first command, Avery for steps with none. Steps 6, 7 and 8 have two actors; the runner switches the acting persona before each command and the rail shows the current one. |
| D-34 | **Capacity input validation.** `INPUT_RANGES` in `value.ts` holds the slider bounds (volume 0–1000, minutes 0–240, adoption 0–1 in 0.05 steps, loaded rate 1–500, costs 0–100,000, maintenance 0–2,000 h). `normalizeInputs` rejects, rather than clamps, a stored value outside them, so a corrupt session falls back to the seed with the notice rather than silently changing a number. |
| D-35 | **Case index route** (M2). `#/cases` lists every open and closed case with status, owner, due date and a link to its workbench. The spec's seven routes give the `Cases` navigation item no destination of its own, and a visitor who leaves a case screen needs a way back that is not the findings table. It adds no command, no state and no §2.2 item; it is a read-only view over `state.cases`. Recorded as spec amendment 18. |
| D-36 | **Same-document deep links** (M2, refines D-07). The store reads `?tour=N` once at start-up. A hash change in an open tab (a pasted link, or a link inside the page) never reloads the document, so `TourDeepLink` watches the router location and enters step N whenever a valid `tour` parameter appears, resetting like a fresh load even when the session is already at that step (D-14). The precedence rule is unchanged: a valid deep link wins over the saved session. |
| D-37 | **Browser-test helpers** (M2, refines D-24). `openCaseByHand`, `actAs`, `expectBlocked`, `expectEveryDisabledActionExplained` and `watchNetwork` live in `e2e/helpers.ts`, shared by `smoke.spec.ts`, `guards.spec.ts` and the M3 `tour.spec.ts`, rather than inside `guards.spec.ts` as D-24 first said. Disabled controls are checked through `aria-describedby`, so a reason that is not programmatically tied to its control fails the test. |
| D-38 | **Step navigation and the finale live in the store** (M3). `enterStep` dispatches the step and navigates to its route in one call, so Back, the dots, `Restart` and a deep link cannot leave the route and the step out of step. The runner navigates to the step's `afterRoute` only when every scripted command applied. The finale is view state (`finale`), cleared by any step or mode change and never persisted: a reload at step 11 returns to step 11 with `Finish`. A run in flight carries a token; `Reset demo`, `Start guided demo`, `Restart` and a deep link move the token, so a run paused between commands abandons itself rather than applying its next command to the replaced session, and the after-route is taken only when the viewer is still on the step's route. `Restart` asks for no confirmation, since the guided state is scripted and reproducible; `Reset demo` keeps its dialog (D-14). |
| D-39 | **Primary button phases** (M3). A step is `before`, `partial` or `done` by comparing the event count with `cumulativeCommandCount` (`tourUi.ts`). The primary button carries the step's label until the step is done, then `Next`, or `Finish` on step 11; a rerun after a rejection starts from the first command that did not apply. The pulse (D-32) shows only while the step is not done and nothing runs. `Return to step` points at `afterRoute` once a step is done, otherwise at `route`. The counter reads `5 / 11` with a hidden `Step 5 of 11` for screen readers. |
| D-40 | **Keyboard handler** (M3, implements D-08). One `keydown` listener on `window` while Guided, mapped by `tourKeyAction` in `keys.ts` and unit-tested: `→` and `Space` press the primary button, `←` Back, `Esc` exits; `Space` stands down when the target is a button; nothing fires while a step runs, inside an input, textarea, select, slider or contenteditable element, in an open dialog, with Alt, Ctrl, Meta or Shift held (browser history and system shortcuts stay theirs), or on key auto-repeat. On the finale card `→` and `Space` do nothing, `←` returns to step 11 and `Esc` exits. The hidden `Step N of 11: title` counter is a `status` live region, and focus returns to the primary button after a run disabled it. |
| D-41 | **Cards keyed to the content column** (M3, refines spec §4.5). Tables switch to cards through a container query on `.page` rather than a viewport query. In Explore the thresholds agree (a 602 px column is a 640 px viewport); with the rail open at 1024–1279 px the column is narrow and the tables stack there too. Tables with six or seven columns (the priority queue and the findings inbox) stack under a 900 px column, which includes the 820 px tablet target and the desktop with the rail open; chips inside a table may wrap their label. Recorded as spec amendment 19. |
| D-42 | **Print** (M3, implements D-17). The bottom-sheet padding under 1024 px, which a Letter page is, is removed in print so the report stays on one page; the report's print compaction rules live in `features.css` so they win over its screen rules. The three E01 screenshots are `docs/screenshots/dashboard-{desktop,tablet,mobile}.png`, captured after step 8 (one verified fix, nothing overdue). |
| D-43 | **Dark theme** (owner request, 2026-12-14 night; moves spec §2.2's "dark theme" and stretch S4 into scope, amendment 20). The viewer's choice lives in `localStorage` under `acda.theme`, apart from the session key, so `Reset demo` and the session rules never touch it; until a choice is made the theme follows `prefers-color-scheme` and tracks changes to it. `initTheme` stamps `data-theme` on `<html>` before the first render; the stylesheet's dark scope is `:root[data-theme='dark']` inside `@media not print`, so print always uses the light tokens. One switch in the masthead (`aria-pressed`, icon plus `Dark`/`Light`), enabled in both modes. E04b audits every route in both themes. |
| D-44 | **Palette** (owner request, 2026-12-14 night; amends spec §4.5 "slate neutrals, one accent"). Red, white and black: white surfaces on a light gray page, near-black text, one red accent (`#c8102e`, ink `#9f0c24`), a black banner; the dark theme re-steps the same roles (`#171718` surfaces, `#d9262f` accent, `#ff6b77` ink). The colours are the owner's choice; no company is named anywhere in the repository and the fictional-data rule stands. Status tones stay the reference set in both themes (the reference palette fixes them, all four clear 3:1 on the dark surface). The P1–P4 ordinal ramp moves to the brand hue and was re-validated with the dataviz validator's `--ordinal` mode in both themes: light `#7a0c1e, #a3122a, #c8102e, #e8697a` (light end 3.12:1), dark `#ff8a94, #ef5663, #c93040, #a82837` (light end 2.58:1); every chip still carries an icon and text. The `approved` status chip wears the ink tone rather than the red accent, so "approved" never reads as a problem. Every hard-coded colour in the stylesheets became a token (`--line`, `--line-soft`, `--line-strong`, `--fill-muted`, `--notice-*`, `--warning-ink`, `--chip-tint`, `--chip-line`, `--accent-ring`); white on the accent and the print block keep their literals. |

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
13. §10 CVP-01: "Applicant verified and approved through the Verification Portal for described defensive security work; matching a tier does not guarantee approval." The source does not state "for a stated defensive purpose" in those words (re-read 2026-12-14).
14. §10 CVP-08: "Data retention required for everyone enrolled in the program." The source says required, not accepted.
15. §5 file tree: add `domain/readiness.ts` (typed accessor over `readiness.json`) and `domain/session.ts`.
16. §6: the `OPEN_CASE` event's `caseId` is the newly created case ID (D-28).
17. §10 header: the pages do not use the phrase "direct model access"; keep it as this project's framing, not a quotation.
18. §4.2 routes: add `#/cases`, a read-only case index with a link to each workbench (D-35). The spec's seven screens are unchanged.
19. §4.5: "Tables become cards when their column is narrower than 602 px (a 640 px viewport in Explore), and tables of six or more columns when it is narrower than 900 px" (D-41).
20. §2.2 and §4.5: the dark theme is in scope (owner request, D-43); the palette is red, white and black with one red accent and a dark theme re-stepped from the same roles (D-44). Stretch S4 is done.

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

### M1 — Domain (2026-12-14) — gate passed

**Source re-read (D-25).** S1, S2 (both URLs), S3 and S4 fetched 2026-12-14, all HTTP 200. Supported as written: Claude Security in beta on Enterprise plans and running on a Mythos model (S1, S4); three tiers named Defense Access, Red Team Access, Specialized Access, approval not guaranteed (S2); CVP-02 to CVP-07 and CVP-09 (S3, S2). Reworded: CVP-01 (the page describes an application with identity verification and a description of the security work, not "verified for a stated defensive purpose") and CVP-08 (the page says data retention is required, not accepted). Noted: no page uses the phrase "direct model access"; S2 also admits individuals to Defense Access; the 2026-12-15 cutoffs for CVP-02 and CVP-03 are one day ahead of the review date. Page dates seen: S2 support article "Updated October 6, 2026"; S2 news post published Oct 6 2026, updated November 18, 2026; S3 and S4 show relative dates only. S4 describes finding verification, per-finding dismissal as duplicate / accepted risk / false positive, re-checks when code changes, and API / connector / webhooks, which is what the §12.2 vendor table claims; it does not describe staff-time measurement. `readiness.json` records `reviewedOn: 2026-12-14`.

**Tests written first** (red: every file failed on a missing module), then the domain: `tests/helpers.ts` (fixture chain through the F01 case on auto-stamped clocks), `seed` (D01, 11 tests), `priority` (D02, 15), `dedupe` (D03, 9), `workflow` (D04 and D-06 replay, 36), `tour` (D05, 17), `value` (D06, 12), `session` (D07, 20), `clock` (8), `metrics` (7), `readiness` (6), `boundary` (12, one per domain file plus the module list). 151 tests in 12 files, with `config.test.ts` from M0.

**Built.** `src/domain/`: `types.ts`, `clock.ts`, `priority.ts`, `dedupe.ts`, `seed.ts`, `workflow.ts` (`apply`, `applyAll`, `replay`, `guardReasons`, `lookupFixture`, `STATUS_LABELS`, `SIMULATED_LABEL`), `metrics.ts` (`kpis`, `pipelineCounts`, `priorityQueue`, `priorityDistribution`, `openWork`, `timeToClosure`, `closedAfterDue`, `recentActivity`, `caseEvents`), `value.ts` (`PRESETS`, `computeValue`, `normalizeInputs`, `presetMatching`, `INPUT_RANGES`, `VALUE_CAPTION`), `tour.ts` (`TOUR_STEPS`, `scriptedCommands`, `stateBeforeStep`, `stateAfterStep`, `totalPresses`), `session.ts` (`restoreSession`, `serializeSession`, `freshSession`), `readiness.ts`. `src/data/`: `scenario.json`, `verification-fixtures.json`, `readiness.json`. Decisions D-28 to D-34 added above; §6 amendments 13 to 17 added. No UI touched.

**Independent review before the commit.** Two reviewers in one workflow (spec conformance; adversarial probing with throwaway tests, deleted afterwards). Both: go-after-fixes, no blocker. Confirmed: all 180 severity × exploitation × exposure × criticality combinations match §7.1 against an independent implementation; deep-frozen state survives every command (no mutation); replay reproduces an 18-event multi-case log and 500 clock advances; `restoreSession` never threw on hostile JSON (`__proto__`, `constructor` as actor, nested payloads, 10,000 events in 224 ms); every §7–§11 number is asserted. Fixes applied from their findings: `apply` and `guardReasons` now reject, instead of throwing, a malformed or non-canonical `at` (`Event time is not a valid scenario time`, via `isScenarioTime`) and a missing payload; a restored event with a far-future or non-canonical time is corrupt (seed plus notice) instead of poisoning the clock; `formatDuration` no longer prints `−0 min` and rejects non-finite input; `scenarioTime` validates `HH:MM`; duplicate canonical choice compares instants, not strings; stored `seq` must run 1..n in both modes; tests now pin the 11 narrations, the pulse targets, every §10 requirement, route and control text, `inForceFrom`, the capacity caption, per-row preset hours, and the full 49-pair status × command matrix (40 rejected, 9 allowed). Cost: 2 Sonnet agents, 174,559 tokens, 97 s; plus one web-fetch agent for the source re-read, 53,121 tokens.

**Commands run and results (local, Node 26.15.0).** `npm test` 151 passed in 12 files. `npm run typecheck` clean. `npm run lint` clean. `npm run build` one chunk, unchanged (the app does not import the domain yet). `npm run size` 81.3 KB gzipped of 200 KB. `npm run test:e2e` 4 passed (M0 smoke, unchanged). `gitleaks detect --no-git` no leaks. Private-term grep: rule text only.

**Deviations and notes.** `DomainEvent.type` is `CommandType`, narrower than the spec's `string`. The OPEN_CASE event carries the new case ID (D-28). `replay` throws on a rejected event; `session.ts` is the only caller that handles untrusted logs and catches it. `whatWouldChange(finding, asset, decision)` added to `priority.ts` for the case screen's "what would change the decision" sentence. `scenario.json` and `readiness.json` are cast through `unknown` to their interfaces; D01 and the readiness tests pin their content.

**Not done.** Nothing from the M1 list. M2 is next: the seven routes in Explore mode, the Guided-mode shell (D-23) and the overview dashboard (D-27), with `src/app/store.tsx` as the only module that touches `sessionStorage`.

### M2 — Screens in Explore mode, plus the Guided-mode shell (2026-12-14) — gate passed

**Built.** `src/app/store.tsx` (`useReducer` over the session, `restoreSession` on init, deep-link precedence, persistence after every change, reset, discard notice; the only module that touches `sessionStorage`) with `useStore.ts` holding the context and hook; `App.tsx` (skip link, banner, frame); `routes.tsx` (eight routes plus `*`); `text.ts` (shared UI strings), `deepLink.ts`, `format.ts` (en-US, true minus, never signed zero), `describe.ts` (plain-language timeline lines). Frame: `Masthead`, `Nav` (sidebar at ≥ 1024 px, bottom tabs below), `PersonaSwitcher` (disabled while Guided, caption `Role simulation, not access control`), `StatusStrip` (clock, `+1 day`, mode, `Reset demo` with `<dialog>`), `GuidedBar` (D-23 shell), `Notice`, `TourDeepLink` (D-36). Components: `Chip` (severity, priority, status, source; icon + text + color), `KpiCard` (count-up, hidden true value), `PipelineFlow` (SVG, stacked below 640 px), `PriorityChart` (ranked bars, ordinal ramp), `Timeline`, `EmptyState`, `ConfirmDialog`, `ActionButton` (disabled + reason through `aria-describedby`), `Page`/`Section` (one `h1` inside `main#main`), `SourceLink`/`SourceLinks`, `SegmentedBar`, `SliderField` (range + number box with a typing draft). Screens: `Overview` (the D-27 dashboard), `Findings`, `CaseList` (D-35), `CaseWorkbench`, `Readiness`, `Value`, `Report`, `About`, `NotFound`. Styles split into `global.css`, `components.css`, `features.css` (tokens, chips, tables that become cards, nav, charts, dialog, print). `src/app/Placeholder.tsx` deleted. `README.md` status line updated. Domain additions: `readiness.ts` gains `requirementStatus` and `assessedCount` so the overview's "0 of 9 assessed" is a selector, not a literal.

**Palette.** The P1–P4 ramp `#134e4a, #0f766e, #0d9488, #14b8a6` passed the dataviz validator as an ordinal, light-mode palette (one hue, monotone lightness, light-end contrast 2.49:1). Status tones are the validator's reference set (`#dc3c3d` critical, `#f18a59` serious, `#fbb315` warning, `#0aac23` good) and never appear without an icon and text.

**Tests.** Unit: `tests/deeplink.test.ts`, `format.test.ts`, `describe.test.ts` (new), `config.test.ts` (index.html title and description pinned to `site.ts`), `readiness.test.ts` (the two selectors): 162 tests in 15 files. Browser: `e2e/helpers.ts` (D-37: `watchNetwork`, `actAs`, `expectBlocked`, `expectEveryDisabledActionExplained`, `statusChip`, `openCaseByHand`), `e2e/guards.spec.ts` (E02; E04a step-6 before state; E04b axe on ten routes including the case route from `openCaseByHand`, an unknown case id and an unknown route; the full §7.3 walk as each persona with every rejection string asserted; reload persistence and deep-link precedence; Reset demo through the dialog), `e2e/smoke.spec.ts` reworked to the dashboard. 7 browser tests × 4 projects = 28.

**Rendered and looked at.** Six screenshots (overview desktop and mobile, case desktop, findings mobile, capacity desktop, readiness tablet). Fixed by eye: requirement ids wrapping mid-word, `Break-even` wrapping, CVP-02 and CVP-03 printing `In force from 2026-12-15` twice (the sentence is already in the summary).

**Independent review before the commit.** One reviewer (Sonnet, read-only, 98,273 tokens, 118 s): verdict go after fixes, twelve items, no hard-rule or scope finding. All twelve applied: deep links are consumed so `Exit tour` works on `#/?tour=1` (D-36 refined; a link-driven entry resets value inputs per D-14); the skip link focuses `main` instead of rewriting the hash; dialog title ids from `useId`, Cancel takes initial focus; the number box keeps a typing draft and the adoption box shows percent; priority targets derive from `RESPONSE_TARGET_DAYS`, readiness counts from the data; `25 words or fewer`; row checkboxes carry the row name; the workbench is keyed by case id; rejection banners are scoped to the persona that caused them; `SourceLinks` separates adjacent sources with a comma; the em dash and the spelled-out counts are gone; `SITE_TITLE` and `SITE_DESCRIPTION` are pinned by a test. A second pass ran as one workflow with two Sonnet agents (82,160 tokens, 89 s). The browser prober wrote a throwaway spec, deleted afterwards, and ran it on desktop and mobile: `#/?tour=1` and `#/findings?tour=2` enter and exit cleanly with the parameter consumed; same-document hash changes to `#/?tour=3` and `#/cases/C-001?tour=5` enter steps 3 and 5; the skip link focuses `main` without changing the route; the two overview dialogs carry distinct title ids; the number box keeps an empty draft, restores on blur, commits 55 as 55%, takes `15` without snapping, clamps 5000 to 1000 and follows the slider; workbench drafts reset between cases; `Reset demo` from step 4 returns to Explore and the seed. 8 of 8 on both projects, verdict go. The code verifier confirmed the fixes with file:line evidence except two: a hidden rejection reappeared when the original persona was selected again, and the number box was inert for spinner arrows and Up/Down until blur. Applied: the store carries an `epoch` that moves on every persona or mode change and a screen keeps a rejection only for the epoch it happened in; the number box commits a valid in-range draft at once and clamps and snaps to the step on blur or Enter; the dead `target ?` guard is gone; a `?tour` link opened after start-up always resets, even for the active step (D-14). The gate was rerun after these fixes.

**Commands run and results (local, Node 26.15.0).** `npm run typecheck` clean. `npm run lint` clean. `npm test` 162 passed in 15 files. `npm run build` one chunk, 370.13 kB raw. `npm run size` 110.4 KB gzipped of 200 KB. `npm run test:e2e` 28 passed (desktop, tablet, mobile, desktop-motion): E02, E04a, E04b (axe: no serious or critical issue on any route), the §7.3 walk, persistence and precedence, reset. `gitleaks detect --no-git` no leaks. Private-term grep over the working tree: no hits.

**Public steps (owner-approved, "yes, push it").** `main` pushed `bd6a7eb..7a85aa8` (484a46a app, 89ce461 tests, 7a85aa8 docs). CI run 49423994635 success; Deploy run 49423994649 success. **Live verification.** `https://northwoodscode.github.io/ai-cyber-defense-accelerator/` returned HTTP 200 and, loaded in Chromium through Playwright: h1 `Overview`, banner text, CSP meta equal to spec §5, KPI tiles and `Start guided demo` visible, bundle `index-Cr3pBG-N.js` (the same hash as the local build); the E02 path works live (`#/?tour=5` enters step 5 with `Awaiting approval`, `Exit tour`, act as Jordan, `Approve` disabled with `Jordan wrote this plan and cannot approve it`); zero cross-origin requests, zero failed requests, zero console errors.

**Deviations and notes.** `#/cases` added as a read-only index (D-35, amendment 18). Browser helpers live in `e2e/helpers.ts` (D-37). The store persists after every session change in both modes, so a value edit made on the capacity screen while Guided is also saved; a step entry replaces it anyway. `data-pulse` is attached on the five pulse targets (D-32) with no consumer until M3. `e2e/smoke.spec.ts` stays until M3 removes it as planned. The `/cases/:id` empty state and `NotFound` are both reachable and pass axe.

**Not done.** Nothing from the M2 list. M3 is next: the tour rail, step runner, Back, dots, finale, keyboard handling, deep-link tests E01/E03/E05/E06, screenshots and the print pass.

### M3 — Tour and polish (2026-12-14) — gate passed

**Built.** `src/app/store.tsx` reworked for the tour: `running`, `stepError` and `finale` view state; `enterStep` (dispatch plus `navigate`, D-38); `runStep` (the commands of the current step through `apply`, 500 ms apart, instant under reduced motion, acting persona switched before each command per D-33 through a `latest` ref, a rejected command shows its reason and stops, `afterRoute` only on success, one session write at the end per D-08); `pressPrimary` (run, then `Next`, then the finale on step 11); `back`, `goToStep`, `restartTour`, `exitTour` (ignored while running), `openDeepLink`; the persist effect skips while a step runs. `src/app/tourUi.ts` (`stepPhase`, `primaryLabel`, `pulseFor`, `returnTarget`, `isOffRoute`, D-39) and `src/app/keys.ts` (`tourKeyAction`, `describeKeyTarget`, D-40). `src/app/frame/TourRail.tsx` replaces `GuidedBar.tsx`: side panel at ≥ 1024 px, bottom sheet below (`region` named `Guided demo`, `data-tour-step`, `data-tour-settled`, `aria-busy`), counter `N / 11` with a hidden `Step N of 11`, title, narration, `Acting as`, the rejection reason as an alert, `Return to step` when off-route, `Back`, one primary button, eleven dots (`aria-current="step"`), `Exit tour`; the finale card (`That is the whole story`, `Explore freely`, `Restart`, `View source`). `ActionButton` reads the store's `pulseTarget` and pulses (`data-pulsing`). `App.tsx` splits into `App` and `Shell` (the guided grid column). Styles: rail and dots, pulse ring retuned, timeline rise (200 ms, off under reduced motion), the container-query card switch (D-41), print rules (D-42). The priority queue and the findings inbox are `table--wide`. `GuidedBar.tsx` and `e2e/smoke.spec.ts` removed.

**Tests.** Unit: `tests/tourui.test.ts` (phase, label, pulse, return target) and `tests/keys.test.ts` (every key mapping, stand-down on buttons, ignored while typing, in a dialog or locked, modifier keys, auto-repeat, the finale): 171 tests in 17 files, plus the owner's two `node --test` cases for the analytics loader that `npm test` now runs. Browser: `e2e/helpers.ts` gains `rail`, `pressPrimary`, `runStepCommands`, `runTour` and `kpiValue`; `e2e/tour.spec.ts` holds E01 (all eleven steps through the primary button; KPI values after step 2 (`5` actionable, `Return to step` lands on the findings inbox), step 6 (`1` overdue, `0` verified, clock `Day 2 · 10:00`, return lands on the case) and step 8 (`1` verified, `0` overdue, `0` awaiting); the finale buttons; zero cross-origin requests, failed requests, console errors or CSP violations; the three screenshots), the E01 keyboard pass (`→`, `Space` once on the focused button, `←`, `Esc`, and nothing while a number box has focus), the finale (`Restart` to step 1, `Explore freely` keeps the events), E03 offline (the whole tour with the network disconnected after load), E05 print (nav, rail, strip and print button hidden, banner fixed as a footer, one Letter page by counting the PDF's page objects), E06 (document and body never wider than the viewport on every route, in Explore and with the rail open at step 4). E04b's axe route list includes `/cases/C-001?tour=4` so the rail is audited. Added after the review: the guarded keys (a `defaultPrevented` recorder proves which keys the tour claimed) and the finale keys on every project; on the motion project only, with `page.clock` paused so the 500 ms wait is held, focus returning to the primary button after a run, and a `Reset` confirmed while step 6 is paused (the acting persona stays Avery, nothing is written). 15 browser tests × 4 projects = 60 entries, 6 of them the motion-only tests skipped on the reduced-motion projects.

**Rendered and looked at.** The rail on desktop and as the bottom sheet, the findings inbox at 1440 px with the rail open and at 820 px, the report as a PDF, and the three committed screenshots. Fixed by eye and by a scripted overflow scan at seven widths: the eleven dots wrapped to a second row in the 320 px rail (gap removed); the six- and seven-column tables overflowed the tablet and the desktop-with-rail column (D-41); the stacked cards split a cell's id and title to opposite edges (left-aligned, summary on its own line); the report printed on two pages because the bottom-sheet padding applies at a Letter page's width (D-42), and the report's print rules in `global.css` were overridden by `features.css` (moved).

**Independent review before the commit.** One reviewer (Sonnet, read-only, 84,581 tokens, 125 s): verdict go after fixes, one bug, two likely bugs, five minor items, no hard-rule or scope finding. Applied: a run paused between commands no longer survives `Reset demo`, `Start guided demo`, `Restart` or a deep link (run token, D-38); modifier keys and auto-repeat are left to the browser and the finale answers only `←` and `Esc` (D-40, unit-tested); focus returns to the primary button after a run disabled it and the hidden counter is a `status` live region; the after-route is taken only when the viewer was on the step's route when the run began; D-36's wording now matches the code (a repeated link resets the active step, D-14); the `pressPrimary` helper waits for the press to take effect before it waits for the rail to settle. Not applied: a reason on the disabled `Back` at step 1 (conventional for a first page; the rail lock itself is announced through `aria-busy`), and `disabled` on `Reset demo` during a run (the token makes it safe). Two browser tests were added for the fixes: the guarded keys, focus return and finale keys on every project, and a `Reset` confirmed while step 6 is paused on its fake clock on the motion project, with a reload proving nothing was written. A second pass ran as one workflow with two Sonnet agents (117,581 tokens, 129 s), read-only. The code refuter could not refute any of the fixes and confirmed each with file:line evidence (a cancelled run never applies a command, navigates or writes; `running` and `runningRef` are both cleared; the one-render-late `finaleRef` gap only repeats an idempotent action; the refocus cannot steal focus from a field). The test critic found that my first versions of the new browser tests were wrong: the press helper waited forever for a primary button the finale card does not have, the focus assertion sat on a one-command step that never renders the locked state, the Reset test did not actually pause the clock and asserted a KPI through a locator, and the finale key checks could pass without the fix. All rewritten: the helper checks the button exists first, the focus and Reset tests run on the motion project with `page.clock` paused so the 500 ms wait is held until `runFor`, the Reset test asserts the acting persona is still Avery after the wake-up (the unfixed runner would have switched to Morgan), and a `defaultPrevented` recorder registered after the app's listener proves which keys the tour claimed. The gate was rerun after these changes.

**Commands run and results (local, Node 26.15.0).** `npm run typecheck` clean. `npm run lint` clean. `npm test` 171 passed in 17 files and the analytics loader's 2 of 2. `npm run build` one chunk, 377.24 kB raw. `npm run size` 117.5 KB gzipped of 200 KB (112.5 KB app chunk, 0.8 KB `analytics.js`, 4.1 KB `umami/script.js`) (the owner's size script now adds `analytics.js` and `umami/script.js`). `npm run test:e2e` 54 passed, 6 skipped (desktop, tablet, mobile, desktop-motion): E01 with the keyboard passes and the finale, E02, E03, E04a, E04b (axe: no serious or critical issue on eleven routes including the rail), E05, E06, the §7.3 walk, persistence and precedence, reset, the two motion-only tests. `gitleaks detect --no-git` no leaks. Private-term grep over the working tree: no hits. Screenshots `docs/screenshots/dashboard-desktop.png`, `dashboard-tablet.png`, `dashboard-mobile.png` written by E01 and committed.

**Public steps.** Owner-approved ("commit it and push once the gate is green"). The first push (`831c367..c5a6dfd`) was incomplete: a failed `git add` left only the two staged removals in 119595f and the docs in c5a6dfd, so that state cannot build and CI fails on it (the deploy job depends on the check, so nothing deployed). Fixed forward in the same session: 2042562 (app), be08e69 (tests and screenshots) and this docs commit, pushed together with the owner's merge 238692e and the M2 docs commit d11b977. CI run 49435794978 and Deploy run 49435794972 for 5c815cb both failed in the browser step on one check: E04b (axe) on the `desktop-motion` project reported `color-contrast` on the case timeline's timestamps. Cause: the M3 timeline rise fades entries from opacity 0 over 200 ms, and the slower runner scanned mid-fade; locally the fade had finished (six green runs). Fix: the axe sweep now waits for every finite animation to finish before each scan (`settleAnimations` in `e2e/helpers.ts`); the deploy job never ran its publish step, so the live site stayed on the M2 build until the fix commit deployed. Fix commit 7cc3591 pushed on the owner's "push the fix once the gate is green": CI run 49436776107 success; Deploy run 49436776079 success. **Live verification** of `https://northwoodscode.github.io/ai-cyber-defense-accelerator/` in Chromium through Playwright: HTTP 200; bundle `index-CgpbVs3H.js` (the same hash as the local gate build); CSP meta equal to `site.ts`; the analytics tag present and the loader silent under WebDriver; the whole tour by the primary button with `5` actionable after step 2, `1` overdue, `0` verified and `Day 2 · 10:00` after step 6, `1` verified, `0` overdue, `0` awaiting on the overview after step 8; the finale's three controls with `View source` pointing at the repository; `Esc` back to Explore; the report as one Letter page; zero cross-origin requests, zero failed requests, zero console errors.

**Deviations and notes.** The owner's Umami pageview commit (831c367, merged into local `main` as 238692e at 18:59) landed during this session; it changes the CSP's `connect-src`, `index.html`, `site.ts`, `tests/config.test.ts`, the `test` and `size` scripts, the About page, the spec and `CLAUDE.md`. The loader stays silent on any origin but the Pages host and under WebDriver, so E01 and E03's zero-cross-origin assertions still hold; the gate was rerun on the merged tree before the commit. Tables stack by content column, not viewport (D-41, amendment 19). The `desktop-motion` project's 20 s timeout needed `test.slow()` on the §7.3 walk, whose count-ups and transitions run with motion. The finale is never persisted (D-38). `Restart` has no confirmation (D-38). Nothing from §2.2 was added.

**Not done.** Nothing from the M3 list. M4 is next: README in the spec's order with the hero screenshot and Mermaid diagram, link preview with `og-image.png`, `SECURITY.md`, recorded Lighthouse scores, and the tour completed on the live URL from a phone and a laptop.

### M3 addendum — dark theme and palette (2026-12-14, night) — gate passed

**Owner request** after the M3 push: a dark theme, and red, white and black as the palette (D-43, D-44, amendment 20). **Built.** `src/app/theme.ts` (pure: `parseTheme`, `resolveTheme`, the `acda.theme` key; plus the storage, system-query and `initTheme` helpers), `useTheme.ts`, `frame/ThemeToggle.tsx` in the masthead, `main.tsx` stamps the theme before the first render, `index.html` declares `color-scheme: light dark`. Tokens in `global.css` rewritten for the brand palette with a dark scope under `@media not print`; every literal colour in the three stylesheets moved to a token (list in D-44). **Validated.** Both ordinal ramps pass the dataviz validator in `--ordinal` mode; contrast of every text-on-surface and white-on-accent pair computed (lowest: white on the dark accent 4.92:1, muted text 6.2:1 light and 7.6:1 dark). **Tests.** `tests/theme.test.ts` (3, written red first); E04b now sweeps all eleven routes in both themes; a new browser test covers the switch (follows the system, choice wins both ways, survives a reload, enabled in Guided mode, untouched by Reset). **Rendered and looked at.** Case, findings, capacity and overview screens in both themes at desktop and phone widths; the toggle round-trips with the stored choice. **Independent review before the commit.** One reviewer (Sonnet, read-only, 56,737 tokens, 73 s): go after fixes, one bug, two likely bugs, three minor items. Applied: links use the ink colour (the fill red was 3.6:1 on the dark surface); the primary button's hover uses a new `--accent-hover` token (the dark ink made white text 2.8:1); the dark axe pass reloads once after registering its init script, because hash routes are same-document navigations and the first version would have audited light twice; the theme choice is stored in the click handler rather than inside the state updater; the switch is hidden in print; and the first-paint flash is gone: `public/theme-init.js`, a tiny blocking same-origin script allowed by the CSP, stamps `data-theme` before the stylesheet paints, with its key pinned to the module's by `tests/config.test.ts`. The dark axe sweep then caught one more thing on every route: the switch's visible text (`Light` while dark was on) was not part of its accessible name (`Dark theme`), a label-in-name failure; the visible label is now `Dark theme` in both states, hidden below 640 px where the name stays. **Commands run and results (local, Node 26.15.0).** `npm run typecheck` clean. `npm run lint` clean. `npm test` 175 passed in 18 files and the analytics loader's 2 of 2. `npm run build` one chunk, 379.25 kB raw. `npm run size` 118.1 KB gzipped of 200 KB. `npm run test:e2e` 58 passed, 6 skipped (16 tests × 4 projects): E01–E06 including E04b in both themes and E05 under the dark theme, the theme switch, the motion-only tests. `gitleaks detect --no-git` no leaks. Private-term grep over the working tree, including the company whose colours were used: no hits. The three dashboard screenshots were recaptured by E01 in the new palette and committed. **Not done.** The first-paint script is not counted by the owner's size script (it is 0.3 KB). **Public steps.** Committed; push awaits the owner's approval.
