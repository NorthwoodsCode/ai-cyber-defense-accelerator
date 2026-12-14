# AI Cyber Defense Accelerator — demo edition

A guided, five-minute browser demonstration of how findings from AI-assisted code review and conventional security tools could become owned, approved and verified remediation work, and what an organization must have in place before it connects a real advanced AI security capability.

**Status:** under construction. Milestone M0 (pipeline, CI and Pages deployment) and M1 (the domain layer: priority policy, duplicate correlation, lifecycle guards, scenario clock, metrics, capacity model, tour script, session rules) are complete and unit-tested. Milestone M2 adds all seven screens in Explore mode, the overview dashboard and the Guided-mode shell. The guided tour itself (M3) is next. The demo will be published at `https://northwoodscode.github.io/ai-cyber-defense-accelerator/` once the guided tour is complete and verified on the live site.

> Independent demonstration • Fictional data • No live AI or enterprise connection

## What you will see in five minutes

- Two simulated tools report overlapping findings. A person confirms the duplicate and both records are kept.
- A deterministic, inspectable priority policy explains why one case goes first.
- An engineer proposes a plan with the evidence that would prove it. A reviewer approves that exact version.
- A recorded fix fails verification. The case cannot close, the plan is revised, and the approval must be renewed.
- A readiness checklist with cited provider requirements, a staff-time capacity model, and a one-page printable summary.

## Real, simulated, proposed

As designed. The "real" column exists as tested domain code from milestone M1; the screens that show it arrive in M2.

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
