// Customer/src/state/actions/bookings/cancelOccurrence.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import { getBookings } from './getBookings';

interface Args {
  id: string | number;
}

export const cancelOccurrence = createAsyncThunk<any, Args>(
  'user/cancelOccurrence',
  async ({ id }, { dispatch, rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'POST',
        path: `${BOOKINGS}/${id}`,
        data: { cancel_occurrence: true },
        processError: false,
      });
      processSuccess('Occurrence cancelled');
      dispatch(getBookings());
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);