// Customer/src/state/actions/bookings/getOneBooking.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getOneBooking = createAsyncThunk<any, string | number>(
  'user/getOneBooking',
  async (id, { rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'GET',
        path: `${BOOKINGS}/${id}`,
        processError: false,
      });
      console.log('res.data?.booking',JSON.stringify(res))
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);