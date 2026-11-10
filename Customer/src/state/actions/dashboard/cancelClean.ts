// Customer/src/state/actions/dashboard/cancelClean.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { getClean } from './getClean';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: { id: string; status: number; review_rating?: number };
  navigation?: any;
}

export const cancelClean = createAsyncThunk<any, Args>(
  'user/cancelClean',
  async ({ payload, navigation }, { dispatch, rejectWithValue }) => {
    try {
      const res = await Client<any>({
        method: 'PUT',
        path: `${REQUEST_CLEANER}/${payload.id}`,
        data: payload,
        processError: false,
      });

      if (res.data?.requires_refresh) {
        processSuccess(res.data?.message ?? 'Request expired.');
        // NOTE: deliberately NOT dispatching getClean() here.
        //
        // Previously this branch dispatched getClean() to refresh state
        // after the "request expired" case. That dispatch raced the backend
        // read replica: the replica could still report the clean as
        // non-terminal (status 0 or 1) for a few hundred ms after the
        // cancellation write, and `getClean.fulfilled` would then re-populate
        // state.clean with a non-terminal clean. HomeScreen's effect saw the
        // non-null clean, flipped isSearching=true, recomputed a fresh
        // 5-minute deadline, and the sheet flickered between the booking
        // form and the search view until the next poll nulled it out again.
        //
        // cancelClean.fulfilled already clears state.clean and latches the
        // cancelled id (see userSlice). The next poll / app-focus refresh
        // will bring state up to date without that race.
        return res.data ?? {};
      }

      processSuccess('Cleaning cancelled');
      // navigation?.navigate?.('dashboard');
      return res.data ?? {};
    } catch (error: any) {
      const msg = error?.response?.data?.message;
      if (msg === 'Clean could not be found!') {
        dispatch(getClean());
      }
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);