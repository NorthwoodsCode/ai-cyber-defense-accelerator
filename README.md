# AI Cyber Defense Accelerator — demo edition

A five-minute guided browser demonstration of how findings from AI-assisted code review and conventional security tools become owned, approved and verified remediation work, and what an organization must have in place before it connects a real advanced AI security capability.

**Live demo:** <https://northwoodscode.github.io/ai-cyber-defense-accelerator/>

> Independent demonstration • Fictional data • No live AI or enterprise connection

[![The overview dashboard at step 8 of the guided tour: five actionable findings, nothing awaiting approval, one verified fix, nothing overdue, and the pipeline from observed to verified](docs/screenshots/dashboard-desktop.png)](https://northwoodscode.github.io/ai-cyber-defense-accelerator/)

## What you will see in five minutes

- Two simulated tools report overlapping findings. A person confirms the duplicate and both records are kept.
- A deterministic, inspectable priority policy explains why one case goes first.
- An engineer proposes a plan with the evidence that would prove it. A reviewer approves that exact version.
- A recorded fix fails verification. The case cannot close, the plan is revised, and the approval must be renewed.
- Every case opens with the question it answers, the answer so far and the next hand-off, all read from the recorded events, and each row of its timeline says how long it waited on the one before. The overview, the report and the tour's finale say how many closures came in late.
- Every case lists who decided what, in order, with each person's role and whether approval, verification and closure were by someone other than the plan's author; the report names the safeguards that left a trace in the log.
- The overview says, per role, which open items the next move waits on and for how long in scenario time, with the overdue mark; a closed case leaves the panel.
- The findings inbox audits its own policy: which of the six rules decided each actionable finding, why, what would change it, and which rule nothing triggered; and it shows how the duplicate pair was decided, by whom and at which log entry.
- The About page replays an event log frame by frame, this session's or the finished demo's, and shows after each event what the same selectors derive: the figures that moved, the pipeline counts and every case's status.
- A readiness checklist with cited provider requirements, a staff-time capacity model that also says from what adoption its costs are covered, what a pilot would have to show on assisted time, volume and loaded rate, and which assumption moves the first year most, and a one-page printable summary.

## Real, simulated, proposed

| Real in this demo | Simulated | Proposed, not built |
|---|---|---|
| Priority rules, duplicate correlation, lifecycle guards, scenario clock, metrics, capacity math | Findings, personas, remediation actions, verification results | Integration with a real security product, ticketing, identity and asset records |

The "real" column is tested domain code; the screens show its output and the guided tour drives it with the same commands the Explore-mode controls use.

## Architecture

```mermaid
flowchart LR
  seed["Seed scenario (fictional)"] --> replay["replay(seed, events)"]
  replay --> state["AppState"]
  state --> selectors["Selectors: metrics, value, readiness"]
  selectors --> screens["Seven screens and the overview dashboard"]
  tour["Tour script, 11 steps"] --> apply["apply(state, command)"]
  explore["Explore-mode controls"] --> apply
  apply -- accepted --> events["Event log"]
  apply -- rejected --> reason["Reason shown on the disabled control"]
  events --> replay
  events --> timeline["Timeline on screen"]
  events --> session["sessionStorage acda.v2, this tab only"]
```

- **Event-sourced state.** `state = replay(seed, events)`; every change goes through `apply(state, command)`, which returns a rejection reason instead of throwing. React never mutates domain state, and the timeline on screen is the event log.
- **Pure domain.** `src/domain/` imports nothing from React or the DOM; every number on screen comes from a tested selector.
- **One bundle, no network.** Hash routing, no lazy routes, no dynamic imports. The production build carries a Content-Security-Policy whose only connection is one optional pageview (see below). The page keeps working offline once loaded.
- **Stack.** React 19.3.1, React Router 8.5.4, lucide-react 1.91.0, TypeScript 5.9.3, Vite 8.4.3, Vitest 5.1.2, Playwright 1.66.0, axe-core for Playwright 4.14.1, ESLint 10.17.0, Lighthouse 13.8.0, Node 26 (pinned in `.nvmrc`). No state, chart, UI or validation library.

## Quality signals

[![CI](https://github.com/NorthwoodsCode/ai-cyber-defense-accelerator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/NorthwoodsCode/ai-cyber-defense-accelerator/actions/workflows/ci.yml)

- **Tests on every push.** 271 unit tests (Vitest, domain, configuration and the tour's presentation helpers) plus 2 tests of the analytics loader; 31 browser tests across four Playwright projects (desktop, tablet, phone, desktop with motion), 113 passing and 11 skipped by design (motion-only checks skip under reduced motion, bottom-sheet checks skip at desktop widths). The browser suite walks all eleven tour steps with the spotlight on the right element at each, asserts zero cross-origin requests, repeats the tour offline, prints the report to one page and runs axe on every route in both themes.
- **Bundle.** 130.7 KB of gzipped JavaScript against a 200 KB budget (`npm run size`).
- **Lighthouse, desktop preset.** Lighthouse 13.8.0 with Chrome 159, run on 2026-12-18 (22:50 UTC) against `vite preview` of the production build at `http://localhost:4173/ai-cyber-defense-accelerator/` (`npm run lighthouse`, simulated throttling):

  | Performance | Accessibility | Best practices | SEO |
  |:-:|:-:|:-:|:-:|
  | 100 | 100 | 100 | 91 |

  The runs of 2026-12-14 against the live URL, of 2026-12-17 and of 2026-12-18 (00:57, 21:44, 22:03, 22:23 and 22:37 UTC) gave the same four scores. The performance figure moves with the machine's load: runs started right after the browser suite scored 88 to 99 on the same builds, with total blocking time the only audit that moved, while the other three scores have never changed. The one failing SEO audit is `robots.txt`, and both reports give the same reason: `Fetch of robots.txt failed: ... CSP violation`. Lighthouse fetches `/robots.txt` from inside the page, and the page's Content-Security-Policy allows no connection except the analytics endpoint, so the fetch is blocked by design. (The host root, which this project site does not control, has no `robots.txt` either; the project path returns 404.) Lighthouse 13 also scores an "agentic browsing" category (`llms.txt`, an ARD manifest); it is not a target and scored 50.
- **Live checks.** After each deploy, an automated Chromium run has opened the live URL and completed the whole tour, in both colour themes since the dark theme landed. The owner completed the tour on the live URL from a phone and a laptop on 2026-12-14.

## Jump to a step

A deep link opens the tour at that step with the scenario in the state the tour would have reached; press the step's button to run it. The tour rings the control it is about to press, then the result it produced; a strip lists what the step changed, read from the same selectors as the dashboard; the last events stay in view beside the rail; a progress track and the finale's figures close the story. Two switches, Dim page and Motion, are per tab, and nothing moves when the system asks for reduced motion.

- Step 6, *The fix that did not hold*: <https://northwoodscode.github.io/ai-cyber-defense-accelerator/#/cases/C-001?tour=6>
- Step 8, *Verified, then closed*: <https://northwoodscode.github.io/ai-cyber-defense-accelerator/#/?tour=8>

## Run it locally

```sh
nvm use
npm ci
npm run dev
```

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run size` and `npm run test:e2e` are the gates CI runs. `npm run og` rebuilds and recaptures the link-preview image; `npm run lighthouse` measures a running `npm run preview`.

## Documents

- [Build specification](docs/build-spec.md)
- [Build plan and decisions](docs/build-plan.md)
- [Security notes](SECURITY.md)

## Public site analytics

The GitHub Pages site uses [Umami Cloud](https://umami.is/) for aggregate traffic. The shared portfolio dashboard groups this project under `cyber-demo`. On the live site, each eligible page load sends a pageview. The reports include browser, device and approximate location. No analytics cookies, replay, form data, query strings, URL fragments, or user identifiers supplied by the app. The browser sends normal connection metadata to Umami. Only the initial document view is sent. Simulated actions and route changes never trigger analytics. The application does not require analytics to start or work.

Local builds, automated browsers, offline sessions and browsers signaling Global Privacy Control or Do Not Track are excluded. To opt out on this browser across the portfolio, set `localStorage.setItem('umami.disabled', '1')` on the Pages origin and reload. Remove that key to opt back in.

The locally served [Umami tracker](https://cloud.umami.is/script.js) is an unmodified MIT-licensed copy in `public/umami/script.js` (SHA-256 `417a0b92f86899cb94acadcfabc431f1dbff2cb8d2b131f029580e3fd26713dd`). Review changes and rerun privacy checks before replacing it. Clear the public website ID in `public/analytics.js` and redeploy to stop collection.

## Limitations

Fictional data. Simulated actions. No live AI. Not an assessment of any organization. Not affiliated with Anthropic. Role simulation is not access control, and the event log is not an audit trail (see [SECURITY.md](SECURITY.md)). The page works offline once loaded (browser test E03); a reload while offline is not supported.

## Author and next steps

Built as an independent portfolio project by [NorthwoodsCode](https://github.com/NorthwoodsCode). The domain core in `src/domain/` is a pure, event-sourced module with no React or DOM imports; everything a backend would do (queue, store, identity) is listed above under "Proposed, not built", and nothing here runs on a server. Related work:

- [dealer-quote-to-order](https://github.com/NorthwoodsCode/dealer-quote-to-order): a spec-first .NET 10 and React proof of concept with synthetic data.
- [quadflow](https://github.com/NorthwoodsCode/quadflow): a four-role coding workflow where nothing ships on its own say-so.
- [fundamentals](https://github.com/NorthwoodsCode/fundamentals): runnable, tested examples of principles, paradigms and patterns.
- [Resume site](https://northwoodscode.github.io/resume/): the evidence behind these projects.

## License

[MIT](LICENSE)
