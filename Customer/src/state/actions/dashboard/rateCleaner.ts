// Customer/src/state/actions/dashboard/rateCleaner.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: {
    id: string;
    status: number;
    review_rating: number;
    review_comment?: string;
    comments?: string;
  };
  cb?: () => void;
}

export const rateCleaner = createAsyncThunk<{}, Args>(
  'user/rateCleaner',
  async ({ payload, cb }, { rejectWithValue }) => {
    try {
      await Client<any>({
        method: 'PUT',
        path: `${REQUEST_CLEANER}/${payload.id}`,
        data: payload,
        processError: false,
      });
      processSuccess('Thanks for your rating');
      cb?.();
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);