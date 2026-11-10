// Customer/src/state/actions/profile/completeProfile.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import type { User } from '../../../domain/models/user';

export const completeProfile = createAsyncThunk<
  { user: User; nextStage: number },
  { data: any; nextStage: number }
>('user/completeProfile', async ({ data, nextStage }, { rejectWithValue }) => {
  try {
    const res = await Client<{ user: User }>({
      method: 'POST',
      path: PROFILE,
      data,
      processError: false,
    });
    if (!res.data?.user) throw new Error('complete_failed');
    return { user: res.data.user, nextStage };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});