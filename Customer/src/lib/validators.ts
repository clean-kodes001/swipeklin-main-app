// Customer/src/lib/validators.ts

// Requires a real TLD (>=3 alpha) and one label before it. Rejects stacked
// TLDs like foo@gmail.co.com — matches the old app's server-side validation.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+\.[A-Za-z]{3,}$/;

export const isEmail = (s: string) => EMAIL_RE.test((s ?? '').trim());

// Loose on format, strict enough to reject junk. The old app leaned on
// libphonenumber-js server-side; we mirror its presence/character set here.
export const isPhone = (s: string) => /^\+?[0-9\s-]{7,15}$/.test((s ?? '').trim());

export const isStrongPassword = (s: string) =>
  s.length >= 8 && /[A-Za-z]/.test(s) && /[0-9]/.test(s);

export const passwordStrength = (s: string) => {
  const rules = {
    length: s.length >= 8,
    lowercase: /[a-z]/.test(s),
    uppercase: /[A-Z]/.test(s),
    number: /[0-9]/.test(s),
    special: /[^A-Za-z0-9]/.test(s),
  };
  const passed = Object.values(rules).filter(Boolean).length;
  return { rules, score: passed };
};

// Canadian postal: A1A 1A1 (excludes D F I O Q U). Space optional.
const CA_POSTAL_RE =
  /^[ABCEGHJKLMNPRSTVXY][0-9][ABCEGHJKLMNPRSTVWXYZ]\s?[0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/i;

export const isCanadianPostalCode = (s: string) =>
  CA_POSTAL_RE.test((s ?? '').replace(/\s+/g, '').toUpperCase());

export const formatCanadianPostalCode = (s: string) => {
  const cleaned = (s ?? '').replace(/\s+/g, '').toUpperCase();
  return cleaned.length > 3
    ? cleaned.slice(0, 3) + ' ' + cleaned.slice(3, 6)
    : cleaned;
};