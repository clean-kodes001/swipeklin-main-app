// Cleaner/store/actions/profile/uploadProfile.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILE } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Save a piece of the profile. `data` is either a FormData (avatar /
 * document uploads) or a plain object (Step3 bio payload).
 * `isUpdate: true` (all current callers) → PUT; otherwise POST.
 * Navigates to `nextPage` if provided.
 */
export const uploadProfile = createAsyncThunk(
  'user/uploadProfile',
  async (
    { navigation, data, isUpdate = false, nextStage, nextPage },
    { rejectWithValue },
  ) => {
    try {
      const isForm = typeof data?.append === 'function';
      const response = await Client({
        method: isUpdate ? 'PUT' : 'POST',
        path: PROFILE,
        data,
        contentType: isForm ? 'multipart/form-data' : 'application/json',
        processError: false,
      });

      const payload = response?.data ?? {};
      const user = payload?.user ?? payload;

      if (user?.id) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      }

      if (nextPage && navigation) {
        navigation.navigate(nextPage);
      }

      return user;
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to save profile',
      });
    }
  },
);