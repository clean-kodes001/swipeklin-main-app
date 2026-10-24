// src/lib/formhandler.ts
// Formik helper — matches the existing Cleaner `formhandler.js` API exactly,
// but typed loosely so it works with both Formik and your own state hooks.

interface FormikLike {
  handleChange: (name: string) => (v: string) => void;
  handleBlur: (name: string) => (e: any) => void;
  values: Record<string, any>;
  errors: Record<string, any>;
}

export const formHandler = (
  name: string,
  form: FormikLike,
  _refs?: unknown,
  _submit?: unknown,
  returnKeyType: 'next' | 'done' | 'send' = 'next',
  init?: boolean,
) => {
  return {
    onChangeText: form.handleChange(name),
    onBlur: form.handleBlur(name),
    value: form.values[name],
    error: form.errors[name],
    initialValue: init ? form.values[name] : null,
    returnKeyType,
  };
};