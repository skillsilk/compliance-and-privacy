# Standard 06: Privacy, Cookie & Regulatory Compliance

All services are **required** to be built for **GDPR, UK-GDPR, ePrivacy/PECR, Global Privacy Control (`Sec-GPC`), and PCI DSS SAQ-A** compliance by default. This applies to **every** service handling personal data or user accounts — including developer portals and SaaS tools with zero third-party analytics or advertising cookies.

---

## 1. GDPR, UK-GDPR & PECR Data Subject Rights

```mermaid
flowchart TD
    Art6["Article 6: Explicit Lawful Basis\n(consent, contractual, legitimate_interest, legal_obligation)"] --> Ingest["Data Ingestion & Storage"]
    Art7["Article 7 & PECR: One-Click Withdrawal\n(RFC 8058 HMAC Unsubscribe)"] --> Suppress["Strict Dispatch Suppression"]
    Art15["Article 15: Right of Access\n(Instant JSON SAR Dossier Export)"] --> Export["Controller Export API"]
    Art17["Article 17: Right to Erasure\n(Delete Record + Anonymize Logs)"] --> Anon["Audit Trail Anonymizer"]
```

### 1.1 Article 6 — Lawful Basis Tracking
Every stored personal/contact record must record explicit compliance metadata:

```json
{
  "gdpr": {
    "status": "compliant",
    "lawfulBasis": "consent",
    "consentTimestamp": "2026-11-08T10:00:00.000Z",
    "consentSource": "web_signup_form",
    "notes": "Opted in via double opt-in form."
  }
}
```

Allowed values: `consent`, `contractual`, `legitimate_interest`, `legal_obligation`.

### 1.2 Article 7 & PECR — One-Click Unsubscribe (RFC 8058)
- Every marketing email MUST include:
  - An HMAC-SHA256 signed one-click unsubscribe URL (`verifySignedToken()` using `crypto.timingSafeEqual`) requiring **no login**.
  - The `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers.
- Once a subject's status transitions to `unsubscribed`, the outbound engine MUST strictly suppress all future marketing communications.

### 1.3 Article 15 — Right of Access (SAR Export)
- Expose an authenticated export endpoint (`GET /api/.../:id/export`) returning an immediate JSON dossier containing:
  - Export timestamp, regulation & controller metadata
  - Full subject profile & custom attributes
  - Complete consent history & lawful basis timestamps
  - Historical communication/interaction receipts

### 1.4 Article 17 — Right to Erasure ("Right to be Forgotten")
- Deleting a data subject (`DELETE /api/.../:id`) MUST:
  1. Permanently delete the subject record from AES-256-GCM encrypted state.
  2. Scan historical delivery/activity logs and redact PII (e.g. replacing email with `[anonymized-gdpr-erasure@redacted.local]`).
  3. Preserve aggregate non-PII counters (e.g. total sent count) without retaining personal identifiers.

### 1.5 Article 13 & 14 — Public Privacy Notice (`/privacy`)
- Every public site/app MUST publish a dedicated, crawlable **Privacy Policy** route (`/privacy`) linked from the public footer, registration/sign-up form, and account security/privacy settings.
- It MUST state: Data Controller identity & privacy contact, categories of personal data collected, processing purposes mapped to Article 6 lawful bases, retention periods, sub-processors (e.g. cloud host, auth, payment processor, OAuth providers), international transfer safeguards, cookie/localStorage inventory (or explicit zero-tracker disclosure), data subject rights (Articles 15–22), and the right to lodge a complaint with the relevant supervisory authority (e.g. UK ICO).

---

## 2. Frontend Cookie Consent, Script Gating & Automatic Purge

> [!NOTE]
> Services that set **zero** analytics, advertising, or third-party tracking cookies/scripts (using strictly necessary auth session & UI preference storage only) are exempt from showing a cookie consent banner under ePrivacy/PECR, **but MUST still disclose strictly necessary storage and honor Global Privacy Control (`Sec-GPC`) in `/privacy`**. As soon as any optional tracker is added, all gating/purge controls below become mandatory.

### 2.1 Zero-PII Consent Tokens & GPC
- Generate client-side consent tokens with `crypto.getRandomValues` (`ct_...`) containing **zero PII** and zero IP/User-Agent fingerprinting.
- Honor browser **Global Privacy Control (`navigator.globalPrivacyControl` / `Sec-GPC`)** automatically when enabled.

### 2.2 Hard-Blocking Scripts & Embeds Prior to Consent
Third-party analytics, pixels, and embeds (`<iframe>`, `<img>`) MUST NOT make network requests before consent is granted:

```html
<!-- External script: inert type + data-turnstile-src prevents preload download -->
<script
  type="text/plain"
  data-turnstile-category="analytics"
  data-turnstile-src="https://analytics.example.com/script.js"
></script>

<!-- Multi-category AND logic -->
<script
  type="text/plain"
  data-turnstile-category="analytics, marketing"
  data-turnstile-src="https://cdn.example.com/attribution.js"
></script>

<!-- Gated third-party iframe -->
<iframe
  data-turnstile-category="marketing"
  data-turnstile-src="https://www.youtube-nocookie.com/embed/VIDEO_ID"
  title="Product Walkthrough"
></iframe>
```

Implementation invariants:
- Preserve deterministic document execution order (`script.async = false` unless original tag had `async`).
- Track activated nodes in a `WeakSet` so scripts never double-execute.
- Attach a `MutationObserver` on `document.documentElement` so dynamically mounted SPA views activate gated nodes automatically.

### 2.3 Consent Mode v2 & Third-Party Signal Bridging
- Synchronously initialize denied defaults in `<head>` before any tag executes:
  - Google Consent Mode v2 (`gtag('consent', 'default', { ad_storage, ad_user_data, ad_personalization, analytics_storage, functionality_storage, personalization_storage, security_storage, ads_data_redaction })`)
  - Microsoft UET (`uetq`) & Clarity (`clarity('consentv2', ...)`)
  - Meta Pixel (`fbq('consent', 'revoke')` -> `'grant'`)
  - TikTok (`ttq`), Pinterest (`pintrk`), HubSpot (`_hsq`), Matomo (`_paq`), PostHog (`posthog`), Shopify (`Shopify.customerPrivacy`)

### 2.4 Automatic Multi-Domain Cookie & `localStorage` Purge
Whenever a visitor rejects optional categories, downgrades preferences, triggers a policy version bump, or resets consent:
- Purge well-known denied tracker identifiers plus custom category `storageKeys` (exact or `*` wildcard globs):
  - **Analytics**: `_ga`, `_ga_*`, `_gid`, `_gat*`, `_clck`, `_clsk`, `_pk_id.*`, `_pk_ses.*`
  - **Marketing**: `_gcl_*`, `_fbp`, `_fbc`, `_uetsid`, `_uetvid`, `_ttp`, `_pin_unauth`, `__hssc`, `__hssrc`, `__hstc`
- Expire matching cookies (`Path=/; Max-Age=0; SameSite=Lax`) across **host-only**, **configured wildcard base domain**, and **every ancestor domain suffix** of `window.location.hostname`, then delete matching `window.localStorage` keys.
- **Protected Keys**: Never purge the consent receipt cookie or keys belonging to `required: true` / `essential` / currently granted categories.
- **Server `HttpOnly` Cookies**: Clear via HMAC-signed `consent.updated` webhooks returning `Set-Cookie: <name>=; Max-Age=0; HttpOnly`.

---

## 3. Payment, Legal & Audit Compliance

1. **PCI DSS SAQ-A**: All card handling stays exclusively inside Stripe-hosted/tokenized elements (`SetupIntent` / `PaymentIntent` / `CIT->MIT` off-session billing). Raw PANs and CVVs never touch our Lambdas, storage, or logs.
2. **Terms & Privacy Acceptance**: Enforce explicit acceptance during registration and record the accepted version & timestamp.
3. **Bounded Audit Retention**:
   - Record administrative actions, RBAC changes, and override logins in an append-only audit log.
   - Apply S3 lifecycle expiration (e.g. `90` days) to raw consent/visitor audit logs so personal metadata is not retained indefinitely.
4. **AI Privacy Guard**: Never leak customer credentials or unnecessary PII into LLM prompts; apply `redactServiceKeys()` on all AI/MCP boundaries.

---

## 4. Mandatory GDPR Launch Checklist

Every repository inheriting `code-skills` MUST pass these checks before production launch:
- [ ] Public `/privacy` page published (Article 13/14) and linked from public footer, sign-up, and account settings.
- [ ] Sign-up requires explicit acceptance of Terms & Privacy Policy and persists acceptance timestamp + Article 6 lawful basis.
- [ ] Authenticated self-service **Right of Access** JSON export endpoint (`GET /api/user/export` or `GET /api/.../:id/export`) returns profile, consent/lawful basis history, and non-secret user metadata.
- [ ] Authenticated self-service **Right to Erasure** deletion endpoint (`DELETE /api/user/account` or `DELETE /api/.../:id`) permanently deletes user/tenant records, removes the Cognito identity, and anonymizes PII in retained historical/audit records (`[anonymized-gdpr-erasure@redacted.local]`).
- [ ] Marketing emails (if any) include RFC 8058 one-click HMAC unsubscribe links and suppress unsubscribed recipients.
- [ ] Optional cookies/trackers are either absent (disclosed as strictly necessary only) or hard-blocked before consent with automatic multi-domain purge and `Sec-GPC` support.
- [ ] Bounded retention policies configured on CloudWatch Logs, S3 buckets, and DynamoDB TTL items.
