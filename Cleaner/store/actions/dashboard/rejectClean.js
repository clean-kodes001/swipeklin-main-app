// Cleaner/store/actions/dashboard/rejectClean.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CLEAN } from '../../../config/apis';
import { Client } from '../../../config/client';
import { resetCleanRequest } from '../../reducer/userSlice';

/**
 * Reject an incoming clean request (status 2). Home.jsx, CleanDetails.jsx
 * and BlockingRequestModal.jsx all dispatch this after the confirmation
 * alert. On success, the reducer clears `cleanRequest` so the modal closes.
 */
export const rejectClean = createAsyncThunk(
  'user/rejectClean',
  async ({ payload, navigation }, { dispatch, rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: `${CLEAN}/${payload.id}`,
        data: payload,
        processError: false,
      });
      dispatch(resetCleanRequest());
      return response?.data?.clean ?? {};
    } catch (error) {
      dispatch(resetCleanRequest());
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to reject request',
      });
    }
  },
);