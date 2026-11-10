// Customer/src/lib/forms/formhandler.ts
// Minimal Formik glue identical to the old app so existing <Input/> screens
// can migrate with no churn. Accepts a Formik instance and returns props.
export interface FormLike {
  values: Record<string, any>;
  errors: Record<string, any>;
  handleChange: (name: string) => (v: any) => void;
  handleBlur: (name: string) => (e: any) => void;
}

export const formHandler = (
  name: string,
  form: FormLike,
  _refs?: any,
  _submit?: any,
  returnKeyType: 'next' | 'done' | 'go' | 'search' | 'send' = 'next',
) => ({
  onChangeText: form.handleChange(name),
  onBlur: form.handleBlur(name),
  value: form.values[name] ?? '',
  error: form.errors[name],
  returnKeyType,
});