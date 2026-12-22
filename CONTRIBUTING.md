# Contributing to Pulse

Thanks for your interest in improving Pulse!

## Getting started

```bash
npm install
npm run dev          # frontend
npm run server       # backend API
```

No database or API keys are needed: storage falls back to in-memory and every
external integration simulates safely.

## Before opening a pull request

All four commands must pass with zero errors:

```bash
npm run lint
npm run build
npm test
npm run validate
```

## Guidelines

- UI stays 100% Amazon Cloudscape (`@cloudscape-design/components`); do not add
  a second component library.
- New external integrations must degrade gracefully when credentials are absent.
- Never commit secrets — `npm run validate` scans every tracked file.
- Add or extend a test for every behaviour change.

## Reporting issues

Use the GitHub issue templates. For security issues, see [SECURITY.md](SECURITY.md).

