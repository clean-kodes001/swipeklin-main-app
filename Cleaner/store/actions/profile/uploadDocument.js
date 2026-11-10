// Cleaner/store/actions/profile/uploadDocument.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE_DOCUMENT } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Upload one document (or the whole set from UpdateDocuments.jsx) via
 * FormData. `data` is always FormData. Returns the updated user document
 * payload so reducer slices can merge it.
 */
export const uploadDocument = createAsyncThunk(
  'user/uploadDocument',
  async (
    { navigation, data, isUpdate = true, nextStage, nextPage },
    { rejectWithValue },
  ) => {
    try {
      const response = await Client({
        method: isUpdate ? 'PUT' : 'POST',
        path: PROFILE_DOCUMENT,
        data,
        contentType: 'multipart/form-data',
        processError: false,
      });

      if (nextPage && navigation) {
        navigation.navigate(nextPage);
      }

      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to upload document',
      });
    }
  },
);