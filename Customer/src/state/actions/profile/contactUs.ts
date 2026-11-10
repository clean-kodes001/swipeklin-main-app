// Customer/src/state/actions/profile/contactUs.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CONTACT_US } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

interface Args {
  payload: { message_title: string; message: string };
  callBack?: () => void;
}

export const contactUs = createAsyncThunk<any, Args>(
  'user/contactUs',
  async ({ payload, callBack }, { rejectWithValue }) => {
    try {
      const res = await Client({
        method: 'POST',
        path: CONTACT_US,
        data: {
          payload: {
            message_title: payload.message_title.trim(),
            message: payload.message.trim(),
          },
        },
        processError: false,
      });
      processSuccess(
        (res as any)?.message ?? 'Your message has been sent successfully!',
      );
      callBack?.();
      return res.data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);