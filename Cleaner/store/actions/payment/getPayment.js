// Cleaner/store/actions/payment/getPayment.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PAYMENT } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetch paginated payment history. Payment/Payments.jsx reads
 * `.payments.data`, `.next_page_url`, `.prev_page_url` from the payload.
 */
export const getPayment = createAsyncThunk(
  'user/getPayment',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: PAYMENT,
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load payments',
      });
    }
  },
);