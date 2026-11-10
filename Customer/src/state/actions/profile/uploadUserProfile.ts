// Customer/src/state/actions/profile/uploadUserProfile.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import { getProfile } from './getProfile';
import type { User } from '../../../domain/models/user';

interface UploadArgs {
  data: FormData;
  navigation?: {
    navigate: (name: string, params?: any) => void;
    goBack: () => void;
  };
  secureUpdate?: boolean;
  securedData?: any;
}

export const uploadUserProfile = createAsyncThunk<User | undefined, UploadArgs>(
  'user/uploadUserProfile',
  async (args, { dispatch, rejectWithValue }) => {
    const { data, navigation, secureUpdate, securedData } = args;
    try {
      const res = await Client<{ user: User }>({
        method: 'POST',
        path: PROFILE,
        data,
        contentType: 'multipart/form-data',
        processError: false,
      });

      if (!res.data?.user) throw new Error('upload_failed');

      if (secureUpdate && navigation) {
        navigation.navigate('EditProfileOtp', { data: securedData });
        return undefined;
      }

      processSuccess('Profile updated successfully');
      dispatch(getProfile());
      navigation?.goBack?.();
      return res.data.user;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);