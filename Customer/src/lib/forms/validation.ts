// Customer/src/lib/forms/validation.ts
import {
  isCanadianPostalCode,
  isEmail,
  isPhone,
  isStrongPassword,
} from '../validators';

export interface FieldError {
  field: string;
  message: string;
}

export const validateEmail = (value: string): FieldError | null =>
  isEmail(value) ? null : { field: 'email', message: 'errors.email_invalid' };

export const validatePhone = (value: string): FieldError | null =>
  isPhone(value) ? null : { field: 'phone', message: 'errors.phone_invalid' };

export const validatePassword = (value: string): FieldError | null =>
  isStrongPassword(value)
    ? null
    : { field: 'password', message: 'errors.password_short' };

export const validatePostalCode = (value: string): FieldError | null =>
  isCanadianPostalCode(value)
    ? null
    : { field: 'postal_code', message: 'errors.postal_code_invalid' };

export const validateConfirmPassword = (
  password: string,
  confirm: string,
): FieldError | null =>
  password === confirm
    ? null
    : { field: 'password_confirmation', message: 'errors.password_mismatch' };

export const validateRequired = (
  field: string,
  value: string | null | undefined,
): FieldError | null =>
  value && String(value).trim().length > 0
    ? null
    : { field, message: 'errors.required_field' };

export const collectErrors = (
  ...results: (FieldError | null)[]
): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const r of results) if (r) out[r.field] = r.message;
  return out;
};