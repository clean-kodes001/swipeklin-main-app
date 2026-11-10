// Customer/src/state/actions/dashboard/clean.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  data: any;
  navigation?: any;
  callBack?: (payload: any) => void;
}

// Backend can reject for several reasons that all map to "you need a card".
// Match loosely so a wording change on the backend doesn't silently break
// the navigation. Handles:
//   - "Please add card to continue"
//   - "Please add a card in your profile to continue"
//   - any future "add (a) card" variant
const isCardRequiredError = (err: any): boolean => {
  const msg =
    err?.response?.data?.message ??
    err?.response?.data?.payment?.message ??
    err?.message ??
    err ??
    '';
  return /add\s*(a\s*)?card/i.test(String(msg));
};

export const clean = createAsyncThunk<any, Args>(
  'user/clean',
  async ({ data, navigation, callBack }, { rejectWithValue }) => {
    try {
      const res = await Client<any>({
        method: 'POST',
        path: REQUEST_CLEANER,
        data,
        processError: false,
      });
      const returnedData = res.data;

      if (returnedData?.payment?.status === 'pending') {
        callBack?.(returnedData);
      } else {
        callBack?.(returnedData?.clean);
      }
      return returnedData?.clean;
    } catch (error: any) {

      // ── Card-required → navigate to the payment methods screen ──────
      if (isCardRequiredError(error)) {
        try {
          // Use the exact route name registered in MainStack.tsx.
          // If your screen is named "PaymentMethod" (capital P/M), use that.
          // If your screen is named "paymentmethod" (all lower), keep that.
          navigation?.navigate?.('PaymentMethod');
        } catch (navErr) {
          console.warn('[clean] navigation to PaymentMethod failed:', navErr);
        }
      }

      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);