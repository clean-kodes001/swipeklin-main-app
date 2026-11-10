// Cleaner/utils/handleFormNumberValues.js
/**
 * Trim non-numeric characters from a value before Formik stores it.
 * `TextInputField` calls this automatically when `valueType === 'number'`.
 */
export const handleFormNumberValues = (setter, text) => {
  const cleaned = String(text ?? '').replace(/[^0-9.]/g, '');
  // Collapse multiple dots into one (e.g. "1.2.3" → "1.23")
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  setter(normalized);
};

export default handleFormNumberValues;