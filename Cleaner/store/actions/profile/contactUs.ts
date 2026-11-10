// Cleaner/store/actions/profile/contactUs.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../config/client';
import { getBackgroundPermissionsAsync } from 'expo-location';

export const contactUs = createAsyncThunk(
  'user/contactUs',
  async ({ payload }, { rejectWithValue }) => {
    try {
      const res = await Client({
        method: 'POST',
        // NO leading slash — Client base URL already ends with '/'.
        path: 'contact-us',
        // Backend requires the body under a top-level `payload` key.
        data: { payload },
        processError: false,
      });

      const body = res?.data ?? res;
      console.log('contact us log',body)
      if (body?.status === 'error') {
        return rejectWithValue(body?.message ?? 'Something went wrong');
      }
      return body;
    } catch (e) {
      const message =
        e?.response?.data?.message ??
        e?.data?.message ??
        e?.message ??
        'Something went wrong';
      return rejectWithValue(message);
    }
  },
);