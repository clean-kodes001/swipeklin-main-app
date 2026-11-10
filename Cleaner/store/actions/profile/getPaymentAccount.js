// Cleaner/store/actions/profile/getPaymentAccount.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { GET_PAYMENT_ACCOUNT } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetch payout configuration: `publishableKey`, `account` (Stripe Connect
 * state + requirements), `bank_accounts`, `card_account`. Consumed by
 * AccountInfomation.jsx and (indirectly) ProfileScreen.
 */
export const getPaymentAccount = createAsyncThunk(
  'user/getPaymentAccount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: GET_PAYMENT_ACCOUNT,
        processError: false,
      });

      console.log('response?.data',response?.data)
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load payout account',
      });
    }
  },
);