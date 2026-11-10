// Customer/src/state/actions/bookings/deleteBooking.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import { getBookings } from './getBookings';

interface Args {
  data: any;
  id: string | number;
  navigation?: any;
}

export const deleteBooking = createAsyncThunk<any, Args>(
  'user/deleteBooking',
  async ({ data, id, navigation }, { dispatch, rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'POST',
        path: `${BOOKINGS}/${id}`,
        data,
        processError: false,
      });
      processSuccess('Booking deleted');
      dispatch(getBookings());
      navigation?.goBack?.();
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);