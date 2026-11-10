// Cleaner/store/actions/profile/addPaymentAccount.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ADD_PAYMENT_ACCOUNT } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Add a payout account (bank via Stripe token from AccountInfomation.jsx).
 * `cb(ok)` fires with `true` on success, `false` on any failure, so the
 * caller can close the form only when the write actually succeeded.
 */
export const addPaymentAccount = createAsyncThunk(
  'user/addPaymentAccount',
  async ({ data, cb }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: ADD_PAYMENT_ACCOUNT,
        data,
        processError: false,
      });
      processSuccessMessage('Payment account was successfully updated');
      if (typeof cb === 'function') cb(true);
      return response?.data ?? {};
    } catch (error) {
      if (typeof cb === 'function') cb(false);
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to add payment account',
      });
    }
  },
);