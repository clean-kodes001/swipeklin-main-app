// Customer/src/state/actions/profile/uploadProfile.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import type { User } from '../../../domain/models/user';

interface Result {
  user: User;
  nextStage?: number;
}

export const uploadProfile = createAsyncThunk<
  Result,
  { data: FormData; nextStage?: number | null }
>('user/uploadProfile', async ({ data, nextStage }, { rejectWithValue }) => {
  try {
    const res = await Client<{ user: User }>({
      method: 'POST',
      path: PROFILE,
      data,
      contentType: 'multipart/form-data',
      processError: false,
    });
    if (!res.data?.user) throw new Error('upload_failed');
    processSuccess('Profile updated successfully');
    return { user: res.data.user, nextStage: nextStage ?? undefined };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});