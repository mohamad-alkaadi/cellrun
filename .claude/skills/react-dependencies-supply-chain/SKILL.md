---
name: react-dependencies-supply-chain
description: Use when adding or updating npm packages, reviewing package.json/lockfile changes, or setting up CI (GitHub Actions) for a React project.
---

# Dependencies and supply chain for React

Every package (and its hundreds of transitive dependencies) runs in your users' browsers with full page access, or in your CI with your secrets.

## Before installing
- Is it worth the code and attack surface? Small helpers can often be written yourself or come from the platform (`URL`, `Intl`, `crypto.randomUUID`).
- Check the exact name (typosquats), maintenance, download count, and whether it has install scripts.

## Lockfile
- Commit `package-lock.json` (or pnpm/yarn lock). Use `npm ci` in CI and builds. Review lockfile diffs in PRs.
- A lockfile makes builds reproducible, not safe.

## Audit
```json
"scripts": { "audit:security": "npm audit --audit-level=high" }
```
Triage findings: dependency path, severity, fix, breaking changes. Don't run `npm audit fix --force` blindly. Use Dependabot or Renovate for steady updates. Dev-only advisories (build tools) matter less than runtime ones, but still check them.

## CI (GitHub Actions)
```yaml
name: Dependency audit
on: [push, pull_request]
permissions:
  contents: read
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<full-commit-sha> # vX.Y.Z
      - uses: actions/setup-node@<full-commit-sha> # vX.Y.Z
        with: { node-version: "24", cache: npm }
      - run: npm ci --ignore-scripts
      - run: npm run audit:security
```
- Pin actions to full commit SHAs (tags can be moved).
- Use minimal `permissions`. Don't expose secrets to fork PRs or `pull_request_target` with untrusted code.
- Build secrets (deploy tokens) live only in the deploy job.

## Runtime integrity
Self-host or bundle third-party scripts. If loaded from a CDN, pin the version and use SRI (react-csp-headers-hosting).
