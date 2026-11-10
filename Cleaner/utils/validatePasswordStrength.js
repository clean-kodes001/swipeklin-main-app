// Cleaner/utils/validatePasswordStrength.js
import { showToast } from './showToast';

/**
 * Checks password rules and returns the updated strength array.
 * Each entry: { id, title, passed: true | false | null }
 *   id 1 → minimum 8 characters
 *   id 2 → one UPPERCASE
 *   id 3 → one special char (!@#$%&*? etc.)
 *   id 4 → one lowercase
 *   id 5 → one digit
 */
export const validatePasswordStrength = (text, _confirm, currentRules) => {
  const value = text ?? '';
  return currentRules.map(rule => {
    let passed = null;
    switch (rule.id) {
      case 1:
        passed = value.length >= 8;
        break;
      case 2:
        passed = /[A-Z]/.test(value);
        break;
      case 3:
        passed = /[^A-Za-z0-9]/.test(value);
        break;
      case 4:
        passed = /[a-z]/.test(value);
        break;
      case 5:
        passed = /\d/.test(value);
        break;
      default:
        passed = null;
    }
    return { ...rule, passed };
  });
};

/**
 * Called from Submit handlers on the password-creation screens.
 * Returns true when the form's password should be blocked (with toast shown),
 * false when the form may proceed.
 */
export const submitValidations = (strengthRules, form) => {
  const password = form?.values?.password ?? '';
  const confirm = form?.values?.password_confirmation ?? '';

  if (!password) {
    showToast({ type: 0, message: 'Password is required' });
    return true;
  }
  if (password.length < 8) {
    showToast({ type: 0, message: 'Password must be at least 8 characters' });
    return true;
  }

  // Only enforce full-strength rules when the array is present AND every rule
  // is currently false (i.e. user hasn't satisfied the strength meter).
  const hasUnmetRule = Array.isArray(strengthRules)
    ? strengthRules.some(r => r.passed === false)
    : false;
  if (hasUnmetRule) {
    const firstFailing = strengthRules.find(r => r.passed === false);
    showToast({ type: 0, message: firstFailing?.title ?? 'Password is too weak' });
    return true;
  }

  if (confirm !== undefined && password !== confirm) {
    showToast({ type: 0, message: 'Passwords do not match' });
    return true;
  }
  return false;
};