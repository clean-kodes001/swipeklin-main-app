
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

import { PROFILE } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

const getErrorMessage = (error) => {
  const responseData = error?.response?.data;

  // Laravel validation errors, e.g. errors.phone[0]
  const validationErrors = responseData?.errors;

  if (validationErrors && typeof validationErrors === 'object') {
    const messages = Object.values(validationErrors)
      .flat()
      .filter((message) => typeof message === 'string');

    if (messages.length > 0) {
      return messages.join('\n');
    }
  }

  return (
    responseData?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
};

/**
 * Handles profile updates and OTP verification requirements.
 */
export const uploadUserProfile = createAsyncThunk(
  'user/uploadUserProfile',
  async (
    {
      data,
      navigation,
      secureUpdate = false,
      securedData = null,
    },
    { rejectWithValue },
  ) => {
    try {
      const isForm = typeof data?.append === 'function';

      const response = await Client({
        method: 'POST',
        path: PROFILE,
        data,
        contentType: isForm
          ? 'multipart/form-data'
          : 'application/json',
        processError: false,
      });

      const payload = response?.data ?? {};

      console.log('Profile API response:', payload);

      // Detect OTP response from the backend.
      const otpSent =
        payload?.status === 'success' &&
        typeof payload?.message === 'string' &&
        payload.message.toLowerCase().includes('otp sent');

      const requiresVerification =
        payload?.requires_verification === true || otpSent;

      if (requiresVerification) {
        if (navigation && securedData) {
          navigation.navigate('editprofileotp', {
            data: securedData,
          });
        } else {
          Alert.alert(
            'Verification required',
            'OTP was sent, but the verification screen could not be opened.',
          );
        }

        return payload;
      }

      // Normal profile update.
      const user = payload?.user ?? payload;

      if (user?.id) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      }

      processSuccessMessage('Profile updated');

      if (navigation && secureUpdate) {
        navigation.goBack();
      }

      return user;
    } catch (error) {
      console.log(
        'Profile update error:',
        error?.response?.data ?? error?.message,
      );

      const message = getErrorMessage(error);

      // Show the actual backend error to the user.
      Alert.alert(
        'Unable to update profile',
        message,
        [{ text: 'OK' }],
      );

      return rejectWithValue({
        message,
        errors: error?.response?.data?.errors ?? null,
      });
    }
  },
);
