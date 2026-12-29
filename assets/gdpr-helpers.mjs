/**
 * Zero-dependency GDPR / UK-GDPR / PECR helper utilities.
 */

export const VALID_LAWFUL_BASES = Object.freeze([
  'consent',
  'contractual',
  'legitimate_interest',
  'legal_obligation'
]);

export const ANONYMIZED_EMAIL = '[anonymized-gdpr-erasure@redacted.local]';

/**
 * Validates that a record includes an explicit GDPR Article 6 lawful basis.
 */
export function assertLawfulBasis(basis) {
  if (!VALID_LAWFUL_BASES.includes(basis)) {
    throw new Error(
      `Invalid GDPR Article 6 lawful basis "${basis}". Expected one of: ${VALID_LAWFUL_BASES.join(', ')}.`
    );
  }
  return basis;
}

/**
 * Detects whether the request carries the Global Privacy Control signal (Sec-GPC: 1).
 */
export function hasGlobalPrivacyControl(headers = {}) {
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === 'sec-gpc' && String(v).trim() === '1') {
      return true;
    }
  }
  return false;
}

/**
 * Builds RFC 8058 one-click unsubscribe headers for marketing/non-essential emails.
 */
export function buildRfc8058Headers(unsubscribeUrl) {
  const url = String(unsubscribeUrl || '').trim();
  if (!url.startsWith('https://')) {
    throw new Error('RFC 8058 unsubscribe URL must use https://');
  }
  return {
    'List-Unsubscribe': `<${url}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
  };
}

/**
 * Anonymizes PII fields in an audit/log object for GDPR Article 17 erasure
 * while preserving non-personal audit integrity.
 */
export function anonymizePiiFields(record, { emailKeys = ['email', 'userEmail'], dropKeys = ['ip', 'name', 'phone'] } = {}) {
  if (!record || typeof record !== 'object') return record;
  const copy = { ...record };
  for (const key of emailKeys) {
    if (key in copy && copy[key]) copy[key] = ANONYMIZED_EMAIL;
  }
  for (const key of dropKeys) {
    if (key in copy) copy[key] = '[redacted]';
  }
  return copy;
}
