// Cleaner/store/actions/dashboard/rateUser.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CLEAN } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Submit the cleaner's rating for a completed clean (status 7). Called from
 * Rate.jsx after the star picker + optional comment.
 */
export const rateUser = createAsyncThunk(
  'user/rateUser',
  async ({ payload, navigation }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'PUT',
        path: `${CLEAN}/${payload.id}`,
        data: payload,
        processError: false,
      });
      processSuccessMessage('Rating submitted');
      if (navigation) navigation.goBack();
      return response?.data?.clean ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to submit rating',
      });
    }
  },
);