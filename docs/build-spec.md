# AI Cyber Defense Accelerator — demo edition
## Build specification v2.0 · GitHub Pages showcase

**Author:** Brandon S. Clark
**Repository:** `NorthwoodsCode/ai-cyber-defense-accelerator`
**Target URL (not yet deployed):** `https://northwoodscode.github.io/ai-cyber-defense-accelerator/`
**Date:** December 14, 2026
**Status:** Specification. Nothing is built.
**Scope:** A guided, self-explanatory showcase that runs in a browser. It is not a tool to install, deploy or operate.
**Public-safe:** This file names no employer, no individual other than the author, and no compensation figure. It may be committed as `docs/build-spec.md`.

---

## 1. Purpose

Show, in under five minutes and without a presenter, how findings from AI-assisted code review and conventional security tools could become owned, approved and verified remediation work, and what an organization must have in place before it connects a real advanced AI security capability.

| Viewer | How they arrive | What they must get |
|---|---|---|
| Executive, alone | A link, on a phone or laptop | Press Start, keep pressing the one highlighted button, understand the story |
| Presenter in a room | Preloaded tab, keyboard | Five-minute run, jump to any step, survive a refresh or dead Wi-Fi |
| Engineer reading the repo | GitHub | Clean domain logic, tests and green CI in a ten-minute skim |

**Success criteria**

1. A first-time visitor completes the guided demo with no instructions outside the page.
2. Every number on screen is derived from state by tested functions. Nothing is a hardcoded display value.
3. The whole demo works after first load with the network disconnected.
4. It is readable and operable at phone, tablet and desktop widths, by keyboard and by touch.
5. The README explains what it is in ten seconds and links to the live site.

**Positioning:** Independent portfolio project. Fictional organization, fictional data. Not affiliated with, endorsed by, or an assessment of any real organization. Not affiliated with Anthropic.

## 2. Scope

### 2.1 Build

- Seven hash routes: overview, findings, case, readiness, value, report, about.
- An 11-step guided tour in which every step runs real domain logic.
- Explore mode: every action the tour performs can also be done by hand, with guards.
- Deterministic rules: priority policy, duplicate correlation, lifecycle guards, scenario clock.
- A read-only, source-linked readiness checklist.
- An hours-only capacity model with three presets.
- A one-page printable report.
- CI, GitHub Pages deployment, and a showcase README.

### 2.2 Do not build

| Cut | Reason |
|---|---|
| File import of any kind (JSON, SARIF) | Nobody will bring data to a showcase |
| Downloads (Markdown, JSON, CSV) | Print covers the leave-behind |
| Manual-vs-assisted benchmark and timers | Six records and one operator prove nothing |
| Staffing, salary or role-cost economics | Not appropriate in public code |
| Editable readiness with evidence capture | Read-only checklist tells the same story |
| `localStorage`, schema migration, cross-visit state | Every visitor should start clean |
| Search, bulk actions, reassignment, dismissal | Not on the demo path |
| Enterprise pilot documents, QA report document | One About section covers it |
| Service worker, dark theme, i18n | Polish that does not change the story |
| Any backend, API call, model call, scanner or connector | See §3 |

### 2.3 Stretch, only after M4 (§16) is live and verified

| ID | Item |
|---|---|
| S1 | What-if policy explorer on the case screen: change exposure, criticality or exploitation and watch the matching rule change, without mutating state |
| S2 | Risk acceptance on a low-priority case (reviewer, reason, review date), counted separately from verified fixes |
| S3 | Autoplay tour (one step every 6 s) for recording |
| S4 | Dark theme via `prefers-color-scheme` |
| S5 | Animated GIF of the tour in the README |

## 3. Hard boundaries

- Fictional data only. No real organization, employee, customer, system, domain, log, secret or source code.
- The public site sends one optional pageview per page load to Umami. Demo actions, case details and route changes stay local.
- No model calls, no claims of Mythos access, no output presented as real AI findings.
- No scanning, probing, exploit content, credential handling or automated remediation.
- Simulated actors, actions and results are labeled as simulated wherever they appear.
- The persona switcher is role simulation, not access control. The event history is a browser-side log, not a tamper-proof audit trail. Say so in the UI and in `SECURITY.md`.
- No compliance, certification, risk-reduction or savings claims.

## 4. Experience

### 4.1 Global frame

- **Banner on every screen:** `Independent demonstration • Fictional data • No live AI or enterprise connection`.
- **Status strip:** scenario clock (`Day 1 · 09:00`), mode (`Guided` or `Explore`), acting persona, `Reset demo` (with confirmation).
- **Navigation:** compact sidebar at 1024 px and wider, bottom tab bar below that.
- **Primary action on the overview:** `Start guided demo`.

### 4.2 Routes

| Route | Screen | Content |
|---|---|---|
| `#/` | Overview | Four KPI cards (actionable findings, awaiting approval, verified fixes, overdue), pipeline strip (observed → actionable → owned → approved → verified), priority queue, recent activity, readiness and capacity teasers |
| `#/findings` | Findings inbox | Six source observations from two tools, source and priority filter chips, duplicate suggestion with confirm or reject, `Open case` |
| `#/cases/:id` | Case workbench | Asset and business context, priority with rule and plain-language reason, owner and due date, plan versions, approval, verification attempts (expected vs observed), event timeline |
| `#/readiness` | Adoption readiness | Two routes to capability, provider requirements, internal controls, source links with review date |
| `#/value` | Capacity model | Editable assumptions, three presets, break-even, labeled as a model |
| `#/report` | One-page summary | Derived from current state, print stylesheet |
| `#/about` | Architecture and trust | Real vs simulated vs proposed, native vs this layer, pilot path, sources, repo link |

### 4.3 Guided tour

- `Start guided demo` resets to the seed (confirm first if explore-mode events exist), sets mode to Guided, shows step 1.
- **Tour rail:** side panel at 1024 px and wider, bottom sheet below that. Shows `4 / 11`, title, narration, acting persona, `Back`, one primary button, clickable step dots, `Exit tour`.
- **Before, action, after.** Entering a step navigates to its route and shows the state before that step's commands, with the relevant control pulsing. The primary button carries the step's action label (§9). Pressing it sends the step's commands through `apply()` in order, about 500 ms apart so each timeline entry lands visibly (instantly under `prefers-reduced-motion`), then moves to the step's after-route if it has one. The button then reads `Next`. Steps with no commands show `Next` straight away.
- If a scripted command is rejected, show the reason and stop. Never fake a state change.
- **Back and step dots** land on step N in its before state, by replaying the scripted events of steps 1 to N−1.
- **Deep link:** `?tour=N` in the hash query (for example `#/?tour=6`). On load: reset, replay steps 1 to N−1, enter Guided mode at step N in its before state.
- **Keyboard:** `→` or `Space` presses the primary button, `←` back, `Esc` exit. Ignored while focus is in an input.
- The rail sets `data-tour-settled="true"` once a step's commands and transitions have finished, so browser tests can wait on it.
- In Guided mode, action buttons stay visible but disabled, with the hint `Guided demo is driving. Exit tour to explore.` Navigation stays free; the rail offers `Return to step`.
- `Exit tour` keeps the current state and switches to Explore.
- After step 11, a finale card offers `Explore freely`, `Restart`, and `View source`.

### 4.4 Explore mode

- Persona switcher: Avery (Coordinator), Jordan (Engineer), Morgan (Reviewer). Caption: `Role simulation, not access control`.
- When a guard blocks an action, the control is disabled and the reason is printed beside it, for example `Jordan wrote this plan and cannot approve it`.
- Each manual event is stamped 30 minutes after the scenario clock. A `+1 day` control advances the clock so overdue can be shown.

### 4.5 Visual and motion standards

- Light theme, slate neutrals, one accent color, system font stack, bundled icons. No CDN, no web fonts.
- Severity, priority and status chips combine icon, text and color. Never color alone.
- Motion: 150–250 ms for KPI count-up, chip changes, timeline inserts and the tour pulse. All motion off under `prefers-reduced-motion`.
- Layout targets: 390×844, 820×1180, 1440×900. Tables become cards below 640 px. No horizontal scrolling at any target.
- Body text 16 px or larger, WCAG AA contrast, visible focus ring, sensible heading order.
- Every empty state says what to do next.

## 5. Architecture

- **Stack:** React, TypeScript (strict), Vite (current stable major; 8.x on the review date), React Router `HashRouter`. Runtime dependencies are limited to `react`, `react-dom`, `react-router` and `lucide-react`. No state, chart, UI or validation library.
- **Node:** the active LTS supported by the installed Vite major, pinned in `.nvmrc` and CI.
- **One bundle:** no lazy routes, no dynamic imports. This is what makes success criterion 3 true.
- **Event-sourced state:** `state = replay(seed, events)`. All changes go through `apply(state, command)`. React never mutates domain state. The timeline on screen is the event log.
- **Session persistence:** `sessionStorage` key `acda.v2` holds `{ schema: 2, events, mode, tourStep, actingPersonaId, valueInputs }`. It exists to survive an accidental refresh. A new tab or visitor starts at the seed. On restore, replay through `apply()`; on any parse error, schema mismatch or rejected event, discard it, start at the seed and show a one-line notice. The key is namespaced because every project site on one `github.io` host shares an origin.
- **Time:** scenario times render from UTC as `Day N · HH:MM`. Never use the viewer's timezone or show calendar dates.
- **Content safety:** render all text as React text nodes. No `dangerouslySetInnerHTML`, no `eval`.
- **CSP:** add a `<meta http-equiv="Content-Security-Policy">` starting from `default-src 'self'; connect-src https://gateway.umami.is/api/send; img-src 'self' data:; base-uri 'self'; form-action 'none'`. Inject it into the production build only, because the dev server's hot reload needs a socket connection. The exact collection URL is the sole connection exception for aggregate pageviews. All script files are served locally. No click tracking, session replay or case data is permitted. Test E01 is the proof.

```text
scenario.json ──► replay(seed, events) ──► AppState ──► selectors/metrics ──► screens
                        ▲                                   │
   tour script ──► apply(state, command) ◄── explore-mode controls
                        │
                 event log ──► timeline, sessionStorage
```

```text
ai-cyber-defense-accelerator/
  README.md  LICENSE  SECURITY.md  CLAUDE.md
  package.json  package-lock.json  .nvmrc
  index.html  vite.config.ts  tsconfig.json  eslint.config.js  playwright.config.ts
  .github/workflows/ci.yml  deploy.yml
  public/  favicon.svg  og-image.png
  src/
    main.tsx
    app/        App.tsx  routes.tsx  store.tsx  styles/
    domain/     types.ts  seed.ts  priority.ts  dedupe.ts  workflow.ts
                clock.ts  metrics.ts  value.ts  tour.ts
    data/       scenario.json  readiness.json  verification-fixtures.json
    features/   overview/  findings/  cases/  readiness/  value/  report/  about/  tour/
    components/
  tests/        domain unit tests
  e2e/          tour.spec.ts  guards.spec.ts
  docs/         build-spec.md  screenshots/
```

`src/domain/` imports nothing from React or the DOM.

## 6. Domain contracts

```ts
type Severity = 'critical' | 'high' | 'medium' | 'low' | 'unknown';
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Exposure = 'external' | 'internal' | 'unknown';
type Criticality = 'high' | 'medium' | 'low' | 'unknown';
type Exploitation = 'confirmed' | 'not-confirmed' | 'unknown';
type Lane = 'Dealer Portal' | 'Platform Operations' | 'Data & Reporting' | 'Service Desk';
type Role = 'coordinator' | 'engineer' | 'reviewer';
type PersonaId = 'avery' | 'jordan' | 'morgan';
type SourceId = 'sim-ai-review' | 'sim-scanner';
type CaseStatus = 'needs-review' | 'assigned' | 'approval-pending' | 'approved'
  | 'verification-pending' | 'verification-failed' | 'verified-closed';

interface Persona { id: PersonaId; name: string; role: Role; }
interface Asset {
  id: string; name: string; lane: Lane; businessProcess: string;
  exposure: Exposure; criticality: Criticality;
}
interface Finding {
  id: string; source: SourceId; assetId: string;
  ruleKey: string; componentKey: string;
  title: string; summary: string;
  severity: Severity; exploitation: Exploitation;
  observedAt: string; mergedInto: string | null;
}
interface PriorityDecision {
  priority: Priority; ruleId: 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';
  provisional: boolean; reasons: string[]; missingContext: string[];
  policyVersion: 'v2';
}
interface Plan {
  version: number; authorId: PersonaId;
  action: string; expectedEvidence: string; submittedAt: string;
}
interface Approval { planVersion: number; approverId: PersonaId; at: string; }
interface VerificationAttempt {
  attempt: number; planVersion: number; result: 'passed' | 'failed';
  expected: string; observed: string;
  verifierId: PersonaId; at: string; provenance: 'simulated';
}
interface RemediationCase {
  id: string; findingId: string; assetId: string; lane: Lane;
  status: CaseStatus; decision: PriorityDecision;
  ownerId: PersonaId | null; dueAt: string | null;
  plan: Plan | null; planHistory: Plan[];
  approval: Approval | null; attempts: VerificationAttempt[];
  closedAt: string | null;
}
interface DuplicateDecision {
  keepId: string; mergedId: string; decision: 'confirmed' | 'rejected';
}
interface DomainEvent {
  seq: number; type: string; at: string; actorId: PersonaId;
  caseId: string | null;
  payload: Record<string, string | number | boolean | null>;
}
interface AppState {
  clock: string; assets: Asset[]; findings: Finding[];
  cases: RemediationCase[]; duplicateDecisions: DuplicateDecision[];
  events: DomainEvent[];
}
type Result =
  | { ok: true; state: AppState; event: DomainEvent }
  | { ok: false; reason: string };
```

Case IDs are assigned in order of opening: `C-001`, `C-002`, and so on.

## 7. Rules

### 7.1 Priority policy v2

Deterministic and inspectable. Not CVSS, not SSVC, not a model. Source severity is always shown beside the operational priority.

Unknown context is evaluated as the worse case. Define:

```text
elevated = (exposure is external or unknown) OR (criticality is high or unknown)
```

First matching rule wins.

| Rule | Condition | Priority |
|---|---|---|
| R1 | exploitation is confirmed AND elevated | P1 |
| R2 | severity is critical AND elevated | P1 |
| R3 | exploitation is confirmed, OR severity is critical, OR (severity is high AND elevated) | P2 |
| R4 | severity is high or medium | P3 |
| R5 | severity is low | P4 |
| R6 | severity is unknown | P2 |

Then apply two post-steps:

1. **Provisional flag.** If severity, exploitation, exposure or criticality is unknown, set `provisional = true` and list each in `missingContext`.
2. **Floor.** A provisional decision is never below P3.

Unknown exploitation is flagged but is not treated as confirmed.

Response targets, fictional: P1 1 day, P2 7 days, P3 30 days, P4 90 days. `dueAt` is set once, at assignment, from the event time.

The case screen shows the rule ID, a plain-language reason, any missing context, and one sentence on what would change the decision.

### 7.2 Duplicate correlation

- Suggest a duplicate when two findings from different sources share `assetId + ruleKey + componentKey`. Never match on title or severity.
- A person decides. `CONFIRM_DUPLICATE` keeps the earlier `observedAt` as canonical, sets `mergedInto` on the other, and keeps both source records visible. `REJECT_DUPLICATE` leaves both actionable and removes the suggestion.
- Actionable findings are those with `mergedInto = null`.

### 7.3 Lifecycle

| # | From | Command | Guard | Result |
|---|---|---|---|---|
| T1 | no case | `OPEN_CASE` | Actor is coordinator. Finding is canonical, has no undecided duplicate suggestion, has no case. | `needs-review`, decision computed |
| T2 | `needs-review` | `ASSIGN` | Actor is coordinator. Owner is an engineer persona. | `assigned`, lane from asset, `dueAt` set |
| T3 | `assigned`, `approved`, `verification-failed` | `SUBMIT_PLAN` | Actor is the owner. Action and expected evidence are non-empty and differ from the current plan. | `approval-pending`, version + 1, approval cleared, old plan to `planHistory` |
| T4 | `approval-pending` | `APPROVE_PLAN` | Actor is reviewer and is not the plan author. | `approved`, approval bound to `plan.version` |
| T5 | `approval-pending` | `REJECT_PLAN` | Same as T4. Reason is non-empty. | `assigned` |
| T6 | `approved` | `RECORD_REMEDIATION` | Actor is the owner. `approval.planVersion = plan.version`. | `verification-pending`, labeled `Simulated — no external action performed` |
| T7 | `verification-pending` | `RECORD_VERIFICATION` | Actor is reviewer and is not the plan author. No passed attempt exists for this version. Result comes from the fixture, never from the actor. | Attempt appended. Failed: `verification-failed`. Passed: stays `verification-pending`, close enabled. |
| T8 | `verification-pending` | `CLOSE_CASE` | Actor is reviewer and is not the plan author. Latest attempt passed and its `planVersion = plan.version`. | `verified-closed`, `closedAt` set |
| T9 | any | `CONFIRM_DUPLICATE`, `REJECT_DUPLICATE` | Actor is coordinator. Suggestion is undecided. | Per §7.2 |
| T10 | Explore only | `ADVANCE_CLOCK` | None. | Clock + 1 day |

Any other status and command pair is rejected: `apply` returns `{ ok: false, reason }`, appends no event, and the UI shows the reason.

### 7.4 Scenario clock

- Seed clock is Day 1 09:00, stored as `2027-01-11T09:00:00Z`. The date is an arbitrary anchor and is never displayed.
- `clock` is the timestamp of the latest event. Tour events carry the scripted times in §9. Explore events are stamped clock + 30 minutes.
- A case is overdue when it is not `verified-closed` and `dueAt < clock`.

### 7.5 Verification fixture

Results are keyed by finding and attempt number. Text stays generic.

| Finding | Attempt | Result | Expected | Observed |
|---|---|---|---|---|
| F01 | 1 | failed | All 12 authorization regression checks pass. | 11 of 12 passed. One legacy route is not covered by the change. |
| F01 | 2 | passed | All 12 authorization regression checks pass. | 12 of 12 passed. |
| any other | 1 | passed | Agreed evidence is present. | Agreed evidence is present. |

### 7.6 Metrics

| Metric | Definition |
|---|---|
| Source observations | All findings, merged or not |
| Actionable findings | Findings with `mergedInto = null` |
| Open work | Actionable findings without a `verified-closed` case |
| Awaiting approval | Cases in `approval-pending` |
| Verified fixes | Cases in `verified-closed` |
| Verification failures | Failed attempts across all cases |
| Overdue | Per §7.4 |
| Time to verified closure | `closedAt` minus the `OPEN_CASE` event time, in scenario time |

## 8. Seed scenario

A fictional building-materials distributor. No logo, no real domain.

**Personas:** Avery (coordinator), Jordan (engineer), Morgan (reviewer). First names only, marked as simulated.

**Sources:** `sim-ai-review` shown as `AI code review (simulated)`; `sim-scanner` shown as `Vulnerability scanner (simulated)`.

| Asset | Name | Lane | Business process | Exposure / criticality |
|---|---|---|---|---|
| A1 | Sample dealer portal | Dealer Portal | Quote and order access | external / high |
| A2 | Sample identity service | Platform Operations | Staff sign-in | internal / high |
| A3 | Sample analytics workspace | Data & Reporting | Reporting | internal / medium |
| A4 | Sample service desk | Service Desk | Employee assistance | internal / medium |
| A5 | Sample integration worker | Dealer Portal | Order data exchange | unknown / high |

Lane names are generic on purpose. Do not replace them with a real organization's team names anywhere in the repository.

| ID | Source | Asset | `ruleKey` / `componentKey` | Title | Severity | Exploitation | Expected |
|---|---|---|---|---|---|---|---|
| F01 | sim-ai-review | A1 | `authz-server-side` / `quote-api` | Server-side authorization review needed | critical | not-confirmed | P1 (R2) |
| F02 | sim-scanner | A1 | `authz-server-side` / `quote-api` | Authorization review needed on quote API | critical | not-confirmed | P1 (R2) |
| F03 | sim-ai-review | A2 | `access-review-overdue` / `staff-directory` | Access review evidence overdue | high | not-confirmed | P2 (R3) |
| F04 | sim-scanner | A3 | `dependency-update-review` / `report-runtime` | Dependency update review needed | medium | not-confirmed | P3 (R4) |
| F05 | sim-scanner | A4 | `access-documentation` / `desk-admin` | Approved-access documentation incomplete | low | not-confirmed | P4 (R5) |
| F06 | sim-ai-review | A5 | `integration-control-context` / `order-sync` | Integration control context missing | unknown | unknown | P2 provisional (R6) |

These are invented control gaps, not vulnerabilities or CVEs. F01 is observed 5 minutes before F02 so it becomes canonical.

## 9. Tour script

Plan text used by the script:

- **v1 action:** Enforce server-side authorization on quote and order endpoints through the standard change process. **Evidence:** all authorization regression checks pass.
- **v2 action:** Extend the change to the legacy quote-export route found in failed verification. **Evidence:** all authorization regression checks pass, including a new check for that route.

| Step | Route (→ after) | Title | Narration | Primary button | Commands (actor, scenario time) |
|---|---|---|---|---|---|
| 1 | `#/` | Six alerts, two tools, no owner | Two security tools reported six issues. Nobody owns them yet, and two look like the same problem. | Next | none |
| 2 | `#/findings` | One problem, reported twice | Both tools flagged the same component on the dealer portal. A person confirms the match, and both source records are kept. | Confirm the match | E1 `CONFIRM_DUPLICATE` F01/F02 (Avery, D1 09:10) |
| 3 | `#/findings` → `#/cases/C-001` | Why this one goes first | Critical severity on an externally reachable, high-criticality system matches rule R2: P1, one-day target. It now has one owner and a due date. | Open and assign | E2 `OPEN_CASE` F01 (Avery, D1 09:20); E3 `ASSIGN` Jordan (Avery, D1 09:30) |
| 4 | `#/cases/C-001` | A plan, not a patch | The engineer proposes a fix and the evidence that would prove it. The author cannot approve their own plan. | Submit plan v1 | E4 `SUBMIT_PLAN` v1 (Jordan, D1 10:30) |
| 5 | `#/cases/C-001` | A second person signs off | A reviewer approves version 1. The approval is bound to that exact version. | Approve v1 | E5 `APPROVE_PLAN` (Morgan, D1 11:30) |
| 6 | `#/cases/C-001` | The fix that did not hold | The fix is recorded, but the regression check fails. The case cannot be closed, and the one-day target has passed. | Record fix and verify | E6 `RECORD_REMEDIATION` (Jordan, D2 08:30); E7 `RECORD_VERIFICATION` (Morgan, D2 10:00) |
| 7 | `#/cases/C-001` | Change the plan, lose the approval | Revising the plan voids the earlier approval. Version 2 needs its own sign-off. | Revise and re-approve | E8 `SUBMIT_PLAN` v2 (Jordan, D2 10:45); E9 `APPROVE_PLAN` (Morgan, D2 11:15) |
| 8 | `#/cases/C-001` → `#/` | Verified, then closed | The check passes against version 2 and an independent reviewer closes the case. It closed five hours late; without verification it would have closed on time and still been broken. | Verify and close | E10 `RECORD_REMEDIATION` (Jordan, D2 13:00); E11 `RECORD_VERIFICATION` (Morgan, D2 14:30); E12 `CLOSE_CASE` (Morgan, D2 14:35) |
| 9 | `#/readiness` | Before any real AI is connected | These are the provider's published requirements, with sources. Nothing here has been assessed; it is the list a real pilot would work through. | Next | none |
| 10 | `#/value` | What the time is worth | An editable capacity model. Move the assumptions and watch break-even move. | Next | none |
| 11 | `#/report` | The one-page version | Everything you just saw, on one printable page. | Finish | none |

A full run is 17 presses of the primary button: 7 actions and 10 advances.

**State after each step's commands have run.** These are test expectations (D05), not display constants.

| After step | Expected state |
|---|---|
| 1 | Observations 6. Actionable 6. Duplicate suggestions 1. P1 2, P2 2, P3 1, P4 1. Cases 0. Clock D1 09:00. |
| 2 | Actionable 5. P1 1, P2 2, P3 1, P4 1. F02 `mergedInto = F01`. Observations still 6. |
| 3 | C-001 `assigned`, owner Jordan, lane Dealer Portal, due D2 09:30, decision P1 / R2 / not provisional. |
| 4 | C-001 `approval-pending`, plan version 1, awaiting approval 1. |
| 5 | C-001 `approved`, `approval.planVersion = 1`. |
| 6 | C-001 `verification-failed`. Verification failures 1. Overdue 1. Clock D2 10:00. |
| 7 | C-001 `approved`, plan version 2, `approval.planVersion = 2`, `planHistory` length 1. |
| 8 | C-001 `verified-closed`. Verified fixes 1. Overdue 0. Open work 4. Verification failures 1. Time to closure 29 h 15 min. Closed 5 h 05 min after `dueAt`. Events 12. |
| 9–11 | Unchanged. |

## 10. Readiness content

Read-only. Statuses for the fictional organization are all `Not assessed`. A `Show fictional example` toggle swaps in a labeled mix of `Evidence needed`, `In progress` and `Demonstrated (fictional)`. No percentage score. No green "approved" state.

**Screen header, two routes to capability** (reviewed 2026-12-14):

- **Claude Security:** in beta on Enterprise plans; its scans run on a Mythos model [S1][S4].
- **Direct model access:** through the Cyber Verification Program. Three tiers. Defense Access is the tier for organizations defending their own systems. Application required, approval not guaranteed [S2].

**Provider requirements, Defense Access.** Each item links to its source and shows the review date. Summarize in 25 words or fewer; do not copy provider text. Red Team Access and Specialized Access carry stricter requirements and are out of scope.

| ID | Requirement | Source |
|---|---|---|
| CVP-01 | Organization verified and approved for a stated defensive purpose | [S2] |
| CVP-02 | Phishing-resistant sign-in (security key, passkey or smartcard); email magic links off. In force from 2026-12-15. | [S3] |
| CVP-03 | Short-lived workload credentials from the platform's identity service; no static or long-lived API keys. In force from 2026-12-15. | [S3] |
| CVP-04 | Each approved user signs in as themselves; no shared seats or sessions; usage attributable | [S3] |
| CVP-05 | Named security contact who receives and acts on alerts | [S3] |
| CVP-06 | Incident reporting clocks: 24 h security incidents, 72 h suspected misuse, 48 h to investigate flagged abuse, 7 days to answer inquiries | [S3] |
| CVP-07 | Notify the provider within 30 days of material change; supply compliance evidence on request | [S3] |
| CVP-08 | Data retention accepted as a condition of enrollment | [S2] |
| CVP-09 | Internal use only unless each external product is separately approved | [S2] |

**Recommended internal controls.** Proposed by this project, not provider mandates. Tags are an illustrative mapping to NIST CSF 2.0 Functions [S5], not a certification.

| ID | Control | CSF tag |
|---|---|---|
| INT-01 | Approved data scope and prohibited-data rules | Govern |
| INT-02 | Named pilot owner, approved users, budget ceiling, success criteria | Govern |
| INT-03 | Inventory of existing tools before building anything new | Identify |
| INT-04 | Least privilege; read-only integration by default | Protect |
| INT-05 | Human validation of AI findings; independent verification of fixes | Detect, Respond |
| INT-06 | Escalation, rollback and emergency suspension procedure | Respond, Recover |

Footer on the screen: `Requirements change. Re-read the sources before acting on this list.`

## 11. Capacity model

A model of staff time, not a savings claim. No staffing or salary inputs.

```text
hours_i       = volume_per_month_i * 12 * adoption_i
                * (manual_minutes_i - assisted_minutes_i) / 60
hours         = sum of hours_i over enabled rows
value         = hours * loaded_rate
recurring     = tool_cost + maintenance_hours * loaded_rate
net           = value - recurring
first_year    = net - setup_cost
break_even_h  = recurring / loaded_rate
```

**Shared defaults:** loaded rate $60/hour, tool cost $5,000/year, maintenance 40 hours/year, setup $3,000 once.

| Work type | Events/month | Manual min | Assisted min (base) | Assisted min (conservative) |
|---|---:|---:|---:|---:|
| Finding triage and routing | 120 | 15 | 6 | 9 |
| Verification and evidence packaging | 60 | 25 | 10 | 15 |
| Access review documentation | 40 | 30 | 12 | 18 |

| Preset | Adoption | Assisted minutes | Hours/year | Value | Recurring cost | Net | First year |
|---|---:|---|---:|---:|---:|---:|---:|
| Conservative | 40% | conservative | 144.0 | $8,640 | $7,400 | $1,240 | −$1,760 |
| Base | 70% | base | 378.0 | $22,680 | $7,400 | $15,280 | $12,280 |
| Optimistic | 85% | base | 459.0 | $27,540 | $7,400 | $20,140 | $17,140 |

Break-even is 123.3 hours/year (about 2.4 hours/week) at the defaults, and 173.3 hours in the first year.

Rules:

- Inputs are sliders with numeric steppers, so out-of-range values cannot be entered: volumes and costs 0 or more, adoption 0–100%, loaded rate above 0.
- Rows can be switched off. A disabled row contributes zero.
- Show negative results when the assisted process is slower. Never clip to zero. Example for D06: triage only, assisted 18 minutes, 70% adoption gives −50.4 hours and a net of −$10,424.
- Also show hours per week and share of one 2,080-hour year (base: 7.3 hours/week, 18.2%).
- `Reset assumptions` restores the Base preset.
- Fixed caption: `Illustrative assumptions. Capacity equivalent, not cash savings. Excludes staffing, licensing terms and opportunity cost. A real pilot would measure these.`

## 12. Report and About

### 12.1 `#/report`

One page, derived from current state, with a `Print` button and a `@media print` stylesheet that hides navigation and the tour rail and keeps the demonstration banner as a footer line.

1. What this demonstrates, in two sentences.
2. Outcomes: observations, actionable findings, verified fixes, verification failures, overdue, time to closure.
3. Readiness: the three provider items a real organization would most likely need to evidence first (CVP-02, CVP-03, CVP-06), with the review date.
4. Capacity: current inputs, hours, net, break-even.
5. Proposed next step: inventory existing tools, agree a narrow authorized pilot, measure a baseline, review results.
6. Limitations: fictional data, simulated actions, no live AI, not an assessment.

### 12.2 `#/about`

**Real, simulated, proposed**

| Real in this demo | Simulated | Proposed, not built |
|---|---|---|
| Priority rules, duplicate correlation, lifecycle guards, clock, metrics, capacity math | Findings, personas, remediation actions, verification results | Integration with a real security product, ticketing, identity and asset records |

**What the vendor product already does, and what this layer adds.** Statements about Claude Security are limited to what [S4] describes on the review date.

| Capability | Claude Security per [S4] | This demo layer |
|---|---|---|
| Find and verify code vulnerabilities | Yes | No. It only consumes findings. |
| Close a finding as duplicate, accepted risk or false positive | Yes, per finding | Correlates across different tools, with a recorded human decision |
| Track whether a fix landed | Re-checks findings when code changes | Plan-versioned approval and an independent verification record |
| Send findings elsewhere | API, connector, webhooks | Not built. A real version would consume these. |
| Business context and accountable owner | Not described in the reviewed source | Asset, lane, owner, due date, priority explanation |
| Staff-time measurement | Not described in the reviewed source | Capacity model |

The first rule of a real pilot: configure what already exists before building anything.

**Pilot path:** Discover (inventory tools, scope, owner, baseline) → Validate (read-only import in an approved test environment) → Trial (human-approved workflow, measured) → Review (configure existing tooling, integrate further, or stop).

Also include: the architecture diagram from §5, the limitations in §3, the source list in §17 with the review date, and a link to the repository.

## 13. Quality bar

### 13.1 Tests

| ID | Type | Expectation |
|---|---|---|
| D01 | Unit | Seed loads: 6 findings, 5 assets, 1 duplicate suggestion, priorities per §8 |
| D02 | Unit | Every rule R1–R6, worst-case handling of unknown exposure and criticality, provisional flag, P3 floor. Include: high / unknown exposure / medium → P2 provisional; low / unknown exposure / medium → P3 provisional. |
| D03 | Unit | Confirm and reject duplicate paths give 5 and 6 actionable findings; opening a case with an undecided suggestion is rejected |
| D04 | Unit | Each row T1–T10 succeeds when its guard holds. Rejections leave state and event count unchanged: author approving own plan, remediation on a stale approval, close after a failed attempt, verification by the author. |
| D05 | Unit | Replaying the tour script yields the §9 state after every step |
| D06 | Unit | Capacity model: three presets per §11, the negative example, a disabled row, zero volume |
| D07 | Unit | Corrupt or mismatched session data restores to the seed without throwing |
| E01 | Browser | Run all 11 steps with the primary button; assert KPI values after steps 2, 6 and 8; assert zero requests to any other origin; capture screenshots at the three layout targets |
| E02 | Browser | Open `#/?tour=5`, exit the tour, act as Jordan: `Approve` is disabled and the reason text is visible |
| E03 | Browser | After load, go offline, then complete the tour |
| E04 | Browser | `#/?tour=6` loads into step 6 in its before state (the §9 state after step 5); no serious or critical axe violations on any route |

Do not report a test as passing unless it ran. Screenshots come from the rendered app only.

### 13.2 Budgets

- JavaScript 200 KB gzipped or less. No web fonts.
- Lighthouse desktop: aim for 95 or higher on performance, accessibility and best practices. Record the actual scores in the README; do not state the target as a result.

## 14. Deployment

- `vite.config.ts`: `base: '/ai-cyber-defense-accelerator/'`. Reference assets through the build base. `HashRouter` makes refresh and direct links work on Pages.
- Repository setting: Pages source is **GitHub Actions**.
- `ci.yml`, on pull requests and pushes: checkout, pinned Node, `npm ci`, lint, typecheck, unit tests, build, browser tests. Read-only permissions.
- `deploy.yml`, on push to the default branch and manual dispatch: build, `actions/configure-pages`, `actions/upload-pages-artifact` with `dist/`, `actions/deploy-pages` to the `github-pages` environment. Permissions `contents: read`, `pages: write`, `id-token: write`. Concurrency group `pages`. Pin actions to commit SHAs following the current recipe in [S7].
- Restrict the `github-pages` environment to the default branch.
- A Pages site is public even when its repository is private [S6]. Nothing sensitive goes in the repository, ever.
- Do not say the site is live until the deployed URL has been opened and the tour completed on it.

## 15. Showcase packaging

- **README, in this order:** one-line description, live link, hero screenshot, "what you will see in five minutes" as five bullets, real vs simulated table, architecture diagram (Mermaid), quality signals (CI badge, test count, recorded Lighthouse scores), deep links to tour steps 6 and 8, three-command local run, limitations, license.
- **Link preview:** `<title>`, meta description, Open Graph title, description and `og-image.png` (1200×630, a real screenshot) so the link unfurls in mail and chat.
- **Favicon:** bundled SVG.
- **Screenshots:** the three E01 captures, stored in `docs/screenshots/`.
- **`SECURITY.md`:** static demo, fictional data, role simulation is not access control, event log is not tamper-proof, how to report a problem.
- **`LICENSE`:** MIT.
- **History:** small, descriptive commits. No scaffold leftovers, commented-out code or unused files.
- **Before the first push:** search the working tree for any real organization, person or compensation reference, using a private list kept outside the repository.

## 16. Build sequence

| Milestone | Deliverable | Gate |
|---|---|---|
| M0 Pipeline first | Scaffold, lint, typecheck, CI, Pages deploy of a placeholder page with the banner | Deployed URL opens |
| M1 Domain | `src/domain/` complete, seed data, tour script | D01–D07 pass. No UI yet. |
| M2 Screens | All seven routes in Explore mode with guards and reasons | E02 passes; every control works by hand |
| M3 Tour and polish | Tour rail, deep links, keyboard, motion, responsive layouts, print stylesheet | E01, E03, E04 pass |
| M4 Showcase | README, link preview, screenshots, `SECURITY.md`, recorded Lighthouse scores | Tour completed on the live URL from a phone and a laptop |
| Stretch | S1–S5 in order | Each ships only with its own test |

## 17. Sources

Reviewed December 14, 2026. Re-read before building the readiness and About screens, and again before any real pilot. These links do not authorize use of any live API or restricted system.

- [S1] Anthropic, Claude Mythos: https://www.anthropic.com/claude/mythos
- [S2] Anthropic, Cyber Verification Program: https://support.claude.com/en/articles/14604842-cyber-verification-program and https://www.anthropic.com/news/cyber-verification-program
- [S3] Anthropic, Cyber Verification Program Security Requirements: https://support.claude.com/en/articles/17202708-cyber-verification-program-security-requirements
- [S4] Anthropic, Use Claude Security: https://support.claude.com/en/articles/14661296-use-claude-security
- [S5] NIST, Cybersecurity Framework 2.0 FAQs: https://www.nist.gov/cyberframework/faqs
- [S6] GitHub, configuring a publishing source: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- [S7] Vite, static deployment: https://vite.dev/guide/static-deploy.html

In the app, link only to this fixed list. Do not scrape or reproduce provider documentation.

## 18. Instructions to Claude Code

1. Read this file fully. Copy Appendix A to `CLAUDE.md` at the repository root before writing code.
2. Work one milestone per session, in order. Plan first, then implement, then run the gate.
3. Write the domain tests from §7–§9 and §11 before the domain code. The numbers in this file are the acceptance criteria.
4. Build only what §2.1 lists. If something in §2.2 seems necessary, stop and ask.
5. Use current stable package versions and record them in the README. If a version forces a change to this design, note the change and the reason.
6. If a requirement cannot be met or verified, say so in the README's limitations. Do not substitute a non-functional mock or claim success.
7. Do not push, publish or change repository settings without the owner's approval.
8. Finish with a summary that separates what was built and tested, what is simulated, what was skipped, and the exact commands run with their results.

**Definition of done:** a stranger opens the live URL, presses `Start guided demo`, reaches the one-page summary at step 11, and every number they saw came from tested domain functions over fictional data.

---

## Appendix A — `CLAUDE.md`

```markdown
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
```
