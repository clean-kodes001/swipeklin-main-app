// Cleaner/store/actions/profile/setDefaultPaymentAccount.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { SET_DEFAULT_PAYMENT_ACCOUNT } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Mark one saved payout account as default. `cb` fires after the request
 * resolves either way so the PayoutBox row can clear its loading state.
 */
export const setDefaultPaymentAccount = createAsyncThunk(
  'user/setDefaultPaymentAccount',
  async ({ id, cb }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: `${SET_DEFAULT_PAYMENT_ACCOUNT}/${id}/default`,
        processError: false,
      });
      processSuccessMessage('Default account updated');
      if (typeof cb === 'function') cb();
      return response?.data ?? {};
    } catch (error) {
      if (typeof cb === 'function') cb();
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to update default account',
      });
    }
  },
);