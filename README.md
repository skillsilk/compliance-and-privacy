# Compliance & Privacy (GDPR/PECR) (`willitscale/compliance-and-privacy`)

> **Visibility:** Private Skill Silk package (`"visibility": "private"`)

GDPR, UK-GDPR, ePrivacy/PECR, Google Consent Mode v2, Global Privacy Control (Sec-GPC), declarative script/iframe gating, multi-domain cookie & storage purging, PCI DSS SAQ-A tokenized billing, and audit logging standards. Use when handling personal data, cookies, analytics, emails, or payments.

## Contents

- `skill.json` — Skill Silk package manifest
- `SKILL.md` — Primary agent instruction entrypoint
- `references/06-compliance.md`

## Using with Skill Silk

Requires a `SILK_TOKEN` belonging to the owning Skill Silk account:

```bash
SILK_TOKEN=<your-token> silk add willitscale/compliance-and-privacy
```

## Publishing / Syncing

1. Push this repository to a **private** GitHub repository at `https://github.com/willitscale/compliance-and-privacy`.
2. In your Skill Silk dashboard, link the repository with `skillPath: "."`.
3. Trigger **Sync Now** or push/release to publish immutable private archives.
