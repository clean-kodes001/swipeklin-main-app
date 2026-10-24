// src/lib/processSuccessMessage.ts
import { showToast } from './showToast';

export const processSuccessMessage = (message: string, info?: boolean): void => {
  showToast({ type: info ? 1 : 2, message });
};