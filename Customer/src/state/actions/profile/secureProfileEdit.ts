// Customer/src/state/actions/profile/secureProfileEdit.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import type { User } from '../../../domain/models/user';

interface Args {
  data: FormData;
  navigation: { goBack: () => void };
  resending?: boolean;
}

export const secureProfileEdit = createAsyncThunk<User | undefined, Args>(
  'user/secureProfileEdit',
  async ({ data, navigation, resending }, { rejectWithValue }) => {
    try {
      const res = await Client<{ user: User }>({
        method: 'POST',
        path: PROFILE,
        data,
        contentType: 'multipart/form-data',
        processError: false,
      });

      console.log('res',res?.data)
      if (!resending) {
        processSuccess('Profile updated successfully');
        navigation.replace('Main');
        return res.data?.user;
      }
      return undefined;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);