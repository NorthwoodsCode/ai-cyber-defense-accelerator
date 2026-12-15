# AI Cyber Defense Accelerator — demo edition

A guided, five-minute browser demonstration of how findings from AI-assisted code review and conventional security tools could become owned, approved and verified remediation work, and what an organization must have in place before it connects a real advanced AI security capability.

**Status:** under construction. Milestones M0 (pipeline, CI and Pages deployment), M1 (the domain layer: priority policy, duplicate correlation, lifecycle guards, scenario clock, metrics, capacity model, tour script, session rules), M2 (all seven screens in Explore mode, the overview dashboard and the Guided-mode shell) and M3 (the eleven-step guided tour: rail, step runner, Back and step dots, keyboard control, finale, print pass; browser tests E01–E06) are complete. The showcase pass (M4: README, link preview, Lighthouse scores, live verification) is next. The demo will be published at `https://northwoodscode.github.io/ai-cyber-defense-accelerator/` once that verification is done.

> Independent demonstration • Fictional data • No live AI or enterprise connection

## What you will see in five minutes

- Two simulated tools report overlapping findings. A person confirms the duplicate and both records are kept.
- A deterministic, inspectable priority policy explains why one case goes first.
- An engineer proposes a plan with the evidence that would prove it. A reviewer approves that exact version.
- A recorded fix fails verification. The case cannot close, the plan is revised, and the approval must be renewed.
- A readiness checklist with cited provider requirements, a staff-time capacity model, and a one-page printable summary.

## Real, simulated, proposed

As designed. The "real" column is tested domain code from milestone M1, shown on the screens built in M2 and walked by the guided tour from M3.

| Real in this demo | Simulated | Proposed, not built |
|---|---|---|
| Priority rules, duplicate correlation, lifecycle guards, scenario clock, metrics, capacity math | Findings, personas, remediation actions, verification results | Integration with a real security product, ticketing, identity and asset records |

## Run it locally

```sh
nvm use
npm ci
npm run dev
```

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run size` and `npm run test:e2e` are the gates CI runs.

## Documents

- [Build specification](docs/build-spec.md)
- [Build plan and decisions](docs/build-plan.md)
- [Security notes](SECURITY.md)

## Limitations

Fictional data. Simulated actions. No live AI. Not an assessment of any organization. Not affiliated with Anthropic. The page is designed to work offline once loaded (verified by a browser test at milestone M3); a reload while offline is not supported.

## License

[MIT](LICENSE)

## Public site analytics

The GitHub Pages site uses [Umami Cloud](https://umami.is/) for aggregate traffic. The shared portfolio dashboard groups this project under `cyber-demo`. On the live site, each eligible page load sends a pageview. The reports include browser, device and approximate location. No analytics cookies, replay, form data, query strings, URL fragments, or user identifiers supplied by the app. The browser sends normal connection metadata to Umami. Only the initial document view is sent. Simulated actions and route changes never trigger analytics. The application does not require analytics to start or work.

Local builds, automated browsers, offline sessions and browsers signaling Global Privacy Control or Do Not Track are excluded. To opt out on this browser across the portfolio, set `localStorage.setItem('umami.disabled', '1')` on the Pages origin and reload. Remove that key to opt back in.

The locally served [Umami tracker](https://cloud.umami.is/script.js) is an unmodified MIT-licensed copy in `public/umami/script.js` (SHA-256 `417a0b92f86899cb94acadcfabc431f1dbff2cb8d2b131f029580e3fd26713dd`). Review changes and rerun privacy checks before replacing it. Clear the public website ID in `public/analytics.js` and redeploy to stop collection.
