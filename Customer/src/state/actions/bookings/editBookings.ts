// Customer/src/state/actions/bookings/editBookings.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  data: any;
  id: string | number;
  navigation?: any;
}

export const editBookings = createAsyncThunk<any, Args>(
  'user/editBookings',
  async ({ data, id, navigation }, { rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'POST',
        path: `${BOOKINGS}/${id}`,
        data,
        processError: false,
      });
      processSuccess('Booking updated');
    //  navigation?.replace?.('dashboard', { screen: 'Bookings' });
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);