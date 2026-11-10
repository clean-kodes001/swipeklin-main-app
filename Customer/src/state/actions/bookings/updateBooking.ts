// Customer/src/state/actions/bookings/updateBooking.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { BOOKINGS } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  data: any;
  id: string | number;
}

export const updateBooking = createAsyncThunk<any, Args>(
  'user/updateBooking',
  async ({ data, id }, { rejectWithValue }) => {
    try {
      const res = await Client<{ booking: any }>({
        method: 'POST',
        path: `${BOOKINGS}/${id}`,
        data,
        processError: false,
      });
      if (data?.status === 1) processSuccess('Schedule activated successfully!');
      else if (data?.status === 0)
        processSuccess('Schedule deactivated successfully!');
      return res.data?.booking;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);