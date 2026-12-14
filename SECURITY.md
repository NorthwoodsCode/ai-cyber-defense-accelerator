# Security

This repository is a static demonstration site published on GitHub Pages. Everything runs in the browser on fictional data.

## What this is, and is not

- **No backend, API, model call, scanner or connector.** The production build ships a Content-Security-Policy with `connect-src 'none'`, so the page cannot make network requests after its own assets load.
- **Fictional data only.** The organization, assets, findings, people and results are invented. Nothing here is an assessment of any real system or organization.
- **Role simulation is not access control.** The persona switcher lets any visitor act as any persona. It demonstrates separation of duties; it does not enforce it for real users.
- **The event history is not an audit trail.** It is a browser-side log kept in `sessionStorage` for the current tab. It is not tamper-proof and it is not shared between tabs or visitors.
- **Simulated actions perform no external action.** Recording a remediation or a verification changes demo state only.
- No secrets, credentials or tokens exist in this repository or its build.

## Reporting a problem

If you find a problem in this site or its build pipeline, open an issue in this repository. For anything you would rather not post publicly, use GitHub's private vulnerability reporting on the repository's Security tab.
