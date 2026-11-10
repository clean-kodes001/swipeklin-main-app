// Customer/src/state/actions/profile/contactSupport.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CONTACT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';

export const contactSupport = createAsyncThunk<
  {},
  { payload: FormData; callBack?: () => void }
>('user/contactSupport', async ({ payload, callBack }, { rejectWithValue }) => {
  try {
    await Client({
      method: 'POST',
      path: CONTACT,
      data: payload,
      contentType: 'multipart/form-data',
      processError: false,
    });
    processSuccess('Your request has been received and we will get back to you!');
    callBack?.();
    return {};
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});