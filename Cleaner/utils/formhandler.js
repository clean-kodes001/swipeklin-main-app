// Cleaner/utils/formhandler.js
/**
 * Spreads the Formik props a TextInputField expects onto a given field.
 *
 * Usage:
 *   <TextInputField {...formHandler('email', form)} ... />
 *
 * Returns the standard Formik surface used across the app:
 *   value, onChangeText, onChange, onBlur, error
 *
 * The 3rd/4th/5th/6th positional args exist because older callers passed
 * overrides in that order (hidden error, custom handler, etc.).
 */
export const formHandler = (
  field,
  form,
  _a,
  _b,
  _c,
  hideError,
) => {
  const value = form?.values?.[field];
  const error = hideError ? undefined : form?.errors?.[field];
  const touched = form?.touched?.[field];

  return {
    value: value == null ? '' : value,
    onChangeText: (text) => form?.setFieldValue?.(field, text),
    onChange: (e) => form?.setFieldValue?.(field, e?.nativeEvent?.text ?? e),
    onBlur: () => form?.setFieldTouched?.(field, true),
    error: touched ? error : undefined,
  };
};

export default formHandler;