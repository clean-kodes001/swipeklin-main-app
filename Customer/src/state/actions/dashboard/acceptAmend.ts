// Customer/src/state/actions/dashboard/acceptAmend.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { AMEND_CLEAN } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: { status: number; notes?: string };
  callBack?: () => void;
}

export const acceptAmend = createAsyncThunk<any, Args>(
  'user/acceptAmend',
  async ({ payload, callBack }, { rejectWithValue }) => {
    try {
      const res = await Client<any>({
        method: 'POST',
        path: AMEND_CLEAN,
        data: payload,
        processError: false,
      });
      processSuccess('Amendment accepted');
      callBack?.();
      return res.data?.clean;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);