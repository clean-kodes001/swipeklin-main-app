// Customer/src/state/actions/dashboard/deletePropertyImage.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const deletePropertyImage = createAsyncThunk<
  {},
  { payload: { id: number | string }; cb?: () => void }
>('user/deletePropertyImage', async ({ payload, cb }, { rejectWithValue }) => {
  try {
    await Client({
      method: 'POST',
      path: `${REQUEST_CLEANER}/delete-image`,
      data: { image_id: payload.id },
      processError: false,
    });
    cb?.();
    return {};
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});