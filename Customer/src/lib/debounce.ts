// Customer/src/lib/debounce.ts
export const debounce = <F extends (...args: any[]) => void>(
  fn: F,
  wait: number,
): ((...args: Parameters<F>) => void) => {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  return function debounced(...args: Parameters<F>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), wait);
  };
};