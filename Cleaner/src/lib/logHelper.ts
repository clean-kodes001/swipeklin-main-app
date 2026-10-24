// src/lib/logHelper.ts
export const logHelper = (value: unknown, valueName: string = 'Log Me'): void => {
  if (!__DEV__) return;
  console.log(`---------------${valueName}----------------`);
  console.log(value);
  console.log(`---------------${valueName}----------------`);
};