// Customer/src/lib/logger.ts
export const logHelper = (value: unknown, valueName = 'Log Me'): void => {
  // eslint-disable-next-line no-console
  console.log(`---------------${valueName}----------------`);
  // eslint-disable-next-line no-console
  console.log(value);
  // eslint-disable-next-line no-console
  console.log(`---------------${valueName}----------------`);
};