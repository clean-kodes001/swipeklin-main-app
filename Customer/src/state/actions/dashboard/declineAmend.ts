// Customer/src/state/actions/dashboard/declineAmend.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { AMEND_CLEAN } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: { status: number; notes?: string };
  callBack?: () => void;
}

export const declineAmend = createAsyncThunk<any, Args>(
  'user/declineAmend',
  async ({ payload, callBack }, { rejectWithValue }) => {
    try {
      const res = await Client<any>({
        method: 'POST',
        path: AMEND_CLEAN,
        data: payload,
        processError: false,
      });
      processSuccess('Amendment declined');
      callBack?.();
      return res.data?.clean;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);