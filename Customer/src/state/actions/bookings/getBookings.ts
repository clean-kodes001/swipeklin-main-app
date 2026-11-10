// Customer/src/state/actions/bookings/getBookings.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getBookings = createAsyncThunk<any>(
  'user/getBookings',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client<{ bookings: any }>({
        method: 'GET',
        path: BOOKINGS,
        processError: false,
      });
      console.log('[getBookings] ✔ response', res?.data);
      return res.data?.bookings;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);