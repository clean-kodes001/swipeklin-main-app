// Customer/src/state/actions/bookings/retryOccurrence.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import { getBookings } from './getBookings';

interface Args {
  id: string | number;
}

export const retryOccurrence = createAsyncThunk<any, Args>(
  'user/retryOccurrence',
  async ({ id }, { dispatch, rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'POST',
        path: `${BOOKINGS}/${id}`,
        data: { retry: true },
        processError: false,
      });
      processSuccess('Occurrence retried');
      dispatch(getBookings());
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);