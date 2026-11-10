// Customer/src/state/actions/payment/getPaymentMethods.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PAYMENTMETHODS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  /**
   * Minimum number of cards the caller expects to see once the request
   * settles. Used after "add card" so we retry until the backend has
   * actually attached the new PaymentMethod to the customer.
   */
  expectCount?: number;
  /** Max total time to keep retrying (ms). Default 5000. */
  timeoutMs?: number;
  /** Gap between attempts (ms). Default 500. */
  intervalMs?: number;
}

const cardCount = (payload: any): number => {
  const methods = payload?.methods;
  const data = methods?.data ?? methods ?? [];
  return Array.isArray(data) ? data.length : 0;
};

export const getPaymentMethods = createAsyncThunk<any, Args | void>(
  'user/getPaymentMethods',
  async (args, { rejectWithValue }) => {
    const expectCount = args?.expectCount ?? 0;
    const timeoutMs = args?.timeoutMs ?? 5000;
    const intervalMs = args?.intervalMs ?? 500;

    const start = Date.now();
    let lastPayload: any = null;
    let lastError: any = null;

    while (Date.now() - start < timeoutMs) {
      try {
        const res = await Client<{ payment: any }>({
          method: 'GET',
          path: PAYMENTMETHODS,
          processError: false,
        });
        lastPayload = res.data?.payment;
        if (cardCount(lastPayload) >= expectCount) {
          return lastPayload;
        }
      } catch (err) {
        lastError = err;
      }
      if (Date.now() - start + intervalMs >= timeoutMs) break;
      await new Promise(r => setTimeout(r, intervalMs));
    }

    if (lastPayload) return lastPayload;
    return rejectWithValue(lastError?.response?.data ?? lastError);
  },
);