// Customer/src/state/actions/dashboard/endClean.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: {
    id: string;
    status: number;
    review_rating?: number;
    review_comment?: string;
    comments?: string;
  };
  navigation?: any;
}

export const endClean = createAsyncThunk<any, Args>(
  'user/endClean',
  async ({ payload }, { rejectWithValue }) => {
    try {
      await Client<any>({
        method: 'PUT',
        path: `${REQUEST_CLEANER}/${payload.id}`,
        data: payload,
        processError: false,
      });
      processSuccess('Cleaning completed');
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);