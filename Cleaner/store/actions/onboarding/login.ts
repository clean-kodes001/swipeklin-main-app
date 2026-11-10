// Cleaner/store/actions/onboarding/login.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LOGIN, ONBOARDING_STATUS } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

// Mirror into the customer store so RootNavigator (which reads from it)
// sees role === 'cleaner' and mounts <CleanerRoot />.
import { store as customerStore } from '../../../../Customer/src/state/store';
import { setUser as setCustomerUser } from '../../../../Customer/src/state/slices/userSlice';

export const login = createAsyncThunk(
  'user/login',
  async ({ data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: LOGIN,
        data,
        processError: true,
      });

      console.log('response', response.data);

      const payload = response?.data ?? {};
      const token = payload?.token;
      const user = payload?.user;

      if (!token || !user) {
        const message =
          payload?.message ?? 'Login failed. Please try again.';
        notifyError(message);
        return rejectWithValue({ message });
      }

      await AsyncStorage.setItem('accessToken', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      await AsyncStorage.setItem('is_logged_in', 'true');

      // 🔑 THE FIX — mirror the RAW user object into the customer store.
      // RootNavigator uses `s.user.user` from the customer store to
      // decide between <CustomerRoot /> and <CleanerRoot />.
      customerStore.dispatch(setCustomerUser(user));

      // Fetch onboarding status so the cleaner root can route correctly.
      let onboardingStatus = null;
      try {
        const statusRes = await Client({
          method: 'GET',
          path: ONBOARDING_STATUS,
          processError: false,
        });
        onboardingStatus = statusRes?.data ?? null;
        if (onboardingStatus) {
          await AsyncStorage.setItem(
            'onboardingStatus',
            JSON.stringify(onboardingStatus),
          );
        }
      } catch {
        // Non-fatal — CleanerRoot will refetch.
      }

      notifySuccess(payload?.message ?? 'Welcome back!');
      return { user, token, onboardingStatus, status: 'success' };
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Login failed. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);