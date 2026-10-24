// src/lib/validators.ts
export const isEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());

export const isPhone = (s: string) => /^\+?[0-9\s-]{7,15}$/.test(s.trim());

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
  return { rules, score: passed }; // 0..5
};