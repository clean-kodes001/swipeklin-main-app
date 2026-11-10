// Cleaner/store/actions/profile/getProfile.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILE } from '../../../config/apis';
import { Client } from '../../../config/client';

export const getProfile = createAsyncThunk(
  'user/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: PROFILE,
        processError: false,
      });

      const payload = response?.data ?? {};
      const user = payload?.user ?? payload;

      if (user?.id) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      }
      return user;
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load profile',
      });
    }
  },
);