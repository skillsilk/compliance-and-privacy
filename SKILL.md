---
name: compliance-and-privacy
description: >-
  GDPR, UK-GDPR, ePrivacy/PECR, Google Consent Mode v2, Global Privacy Control
  (Sec-GPC), declarative script/iframe gating, multi-domain cookie & storage
  purging, PCI DSS SAQ-A tokenized billing, and audit logging standards. Use
  when handling personal data, cookies, analytics, emails, or payments.
---

# Compliance & Privacy Skill

GDPR, UK-GDPR, and ePrivacy/PECR compliance is **mandatory** for every service handling personal data or user accounts — including apps with zero third-party analytics or advertising cookies.

## 1. GDPR, UK-GDPR & PECR Data Subject Rights
1. **Article 6 — Explicit Lawful Basis**:
   - Every personal data / contact record must carry explicit lawful basis metadata:
     `{ status, lawfulBasis: "consent" | "contractual" | "legitimate_interest" | "legal_obligation", consentTimestamp, consentSource, notes }`.
2. **Article 7 & PECR — One-Click Consent Withdrawal (RFC 8058)**:
   - Marketing emails MUST include an HMAC-SHA256 signed one-click unsubscribe link and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header that works without login.
   - Once marked `unsubscribed`, the dispatch engine MUST strictly suppress all future marketing sends.
3. **Article 13 & 14 — Public Privacy Notice (`/privacy`)**:
   - Every public site/app MUST expose a crawlable `/privacy` page linked from the footer, sign-up form, and account settings detailing controller identity, privacy contact, data collected, Article 6 lawful bases, retention periods, sub-processors, international transfers, cookie/storage inventory (or zero-tracker disclosure), data subject rights, and supervisory authority complaint rights (e.g. UK ICO).
4. **Article 15 — Right of Access (SAR Dossier Export)**:
   - Provide an instant authenticated JSON export endpoint (`GET /api/user/export` or `GET /api/.../:id/export`) returning profile, lawful basis/consent history, preferences, and non-secret communication/account/audit metadata (never raw secrets, hashes, or encrypted tokens).
5. **Article 17 — Right to Erasure ("Right to be Forgotten")**:
   - Self-service deletion (`DELETE /api/user/account` or `DELETE /api/.../:id`) MUST permanently remove the subject record from encrypted state, delete the Cognito user when erasing an account, AND redact/anonymize their PII in retained historical/audit logs (e.g. `[anonymized-gdpr-erasure@redacted.local]`) while preserving non-PII aggregate metrics.

## 2. Frontend Cookie Consent, Script Gating & Automatic Purge
*Services using strictly necessary auth/UI storage only (zero analytics/ad trackers) do not require a cookie banner under ePrivacy/PECR, but MUST disclose storage usage and honor `Sec-GPC` in `/privacy`. Adding any optional tracker makes all controls below mandatory.*
1. **Zero-PII Consent Tokens**:
   - Generate client-side consent receipts with `crypto.getRandomValues` (`ct_...`) — zero PII, zero IP/UA fingerprinting.
   - Honor browser **Global Privacy Control (`navigator.globalPrivacyControl` / `Sec-GPC`)** automatically.
2. **Hard-Block Third-Party Scripts & Embeds Before Consent**:
   - Never load analytics/marketing scripts or tracking iframes before consent is granted.
   - Use declarative gating:
     - Scripts: `<script type="text/plain" data-turnstile-category="analytics" data-turnstile-src="https://..."></script>`
     - Iframes/pixels: `<iframe data-turnstile-category="marketing" data-turnstile-src="https://..."></iframe>`
   - Support comma-separated `AND` categories and `MutationObserver` activation for dynamically mounted SPA views.
3. **Consent Mode v2 & Third-Party Signal Sync**:
   - Synchronously set denied defaults (`gtag('consent', 'default', ...)`, `uetq`, `clarity`, `fbq('consent', 'revoke')`, `posthog`, etc.) in `<head>` before any tag fires, then emit structured updates when consent changes.
4. **Automatic Multi-Domain Cookie & `localStorage` Purge**:
   - On opt-out, downgrade, policy version bump, or reset: actively purge rejected tracker cookies (`_ga*`, `_gid`, `_gcl_*`, `_fbp`, `_fbc`, `_uetsid`, `_ttp`, plus category `storageKeys`) across host-only, configured wildcard base domain, and every ancestor domain suffix, plus matching `localStorage` keys.
   - Never purge essential/required keys or the consent receipt cookie itself.
   - Clear `HttpOnly` server cookies via signed `consent.updated` webhooks (`Set-Cookie: <name>=; Max-Age=0; HttpOnly`).

## 3. Payments, Terms & Auditability
1. **PCI DSS SAQ-A Only**: Use Stripe-hosted/tokenized payment flows exclusively. Raw PANs, card numbers, and CVVs must never touch application servers, Lambdas, or logs.
2. **Terms & Privacy Acceptance**: Enforce explicit acceptance of Terms & Privacy Policy at sign-up and record acceptance timestamps.
3. **Bounded Audit Retention**: Log all admin actions, override logins, and consent receipts to dedicated audit trails with lifecycle retention policies (e.g. 90-day S3 expiry for raw consent audit logs, 14-day CloudWatch/build logs).
4. **Zero Credential/PII Leakage to AI**: Never pass raw credentials or unnecessary PII to external LLMs; always apply `redactServiceKeys()`.
