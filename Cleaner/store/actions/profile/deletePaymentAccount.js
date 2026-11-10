// Cleaner/store/actions/profile/deletePaymentAccount.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { DELETE_PAYMENT_ACCOUNT } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Delete a saved payout account. `cb` fires after the request resolves either
 * way so AccountInfomation can clear its loading spinner.
 */
export const deletePaymentAccount = createAsyncThunk(
  'user/deletePaymentAccount',
  async ({ id, cb }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'DELETE',
        path: `${DELETE_PAYMENT_ACCOUNT}/${id}`,
        processError: false,
      });
      processSuccessMessage('Payment account deleted');
      if (typeof cb === 'function') cb();
      return response?.data ?? {};
    } catch (error) {
      if (typeof cb === 'function') cb();
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to delete payment account',
      });
    }
  },
);