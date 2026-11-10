// Cleaner/store/actions/dashboard/handleRejectWalkthrouh.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CLEAN } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Cancel the clean during the walk-through phase (status 5). Distinct from
 * `cancelClean` only in the status code — the endpoint is the same. Kept as
 * its own thunk because CleanDetailsButtons imports it by name.
 */
export const rejectWalkthrouh = createAsyncThunk(
  'user/rejectWalkthrouh',
  async ({ payload, navigation }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'PUT',
        path: `${CLEAN}/${payload.id}`,
        data: payload,
        processError: false,
      });
      return response?.data?.clean ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to cancel walk-through',
      });
    }
  },
);