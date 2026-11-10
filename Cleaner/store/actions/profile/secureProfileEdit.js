// Cleaner/store/actions/profile/secureProfileEdit.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILE } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Save profile changes that require OTP (email / phone / address changes).
 * - `resending: true` → user asked for a new OTP, navigate to OTP screen.
 * - `resending: false` + `data.otp` → verify code and apply the change.
 */
export const secureProfileEdit = createAsyncThunk(
  'user/secureProfileEdit',
  async ({ data, navigation, resending = false }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'PUT',
        path: PROFILE,
        data,
        contentType: 'multipart/form-data',
        processError: false,
      });

      const payload = response?.data ?? {};
      const user = payload?.user ?? payload;

      if (!resending && user?.id) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
        if (navigation) navigation.goBack();
        processSuccessMessage('Profile updated');
        return user;
      }

      if (resending && navigation) {
        navigation.navigate('editprofileotp', { data: payload });
      }

      return payload;
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to save profile',
      });
    }
  },
);