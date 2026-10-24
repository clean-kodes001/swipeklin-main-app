// src/lib/validators.ts
export const isEmail = (s: string): boolean =>
  /^[^\s@]+@[^\s@.]+\.[A-Za-z]{3,}$/.test(s.trim());

export const isPhone = (s: string): boolean =>
  /^\+?[0-9\s-]{7,15}$/.test(s.trim());

export const isStrongPassword = (s: string): boolean =>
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
  return { rules, score: passed }; // 0..5
};

export const isPostalCodeCA = (s: string): boolean => {
  const clean = s.replace(/\s/g, '').toUpperCase();
  return /^[ABCEGHJKLMNPRSTVXY][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/.test(clean);
};

export const formatPostalCodeCA = (s: string): string => {
  const clean = s.replace(/\s/g, '').toUpperCase();
  if (clean.length !== 6) return s.toUpperCase();
  return `${clean.slice(0, 3)} ${clean.slice(3)}`;
};