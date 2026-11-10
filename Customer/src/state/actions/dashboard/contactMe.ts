// Customer/src/state/actions/dashboard/contactMe.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CONTACT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: { task_type_id: number; reason: string; clean_id?: string };
  callBack?: () => void;
}

export const contactMe = createAsyncThunk<{}, Args>(
  'user/contactMe',
  async ({ payload, callBack }, { rejectWithValue }) => {
    try {
      await Client({
        method: 'POST',
        path: CONTACT,
        data: payload,
        processError: false,
      });
      processSuccess('Request sent');
      callBack?.();
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);