// Cleaner/store/actions/profile/contactSupport.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CONTACT } from '../../../config/apis';
import { Client } from '../../../config/client';
import { processSuccessMessage } from '../../../utils/processSuccessMessage';

/**
 * Submit the "request a name/gender/DOB change" ticket from ContactSupport.jsx.
 * Payload is FormData (identity document attached). `callBack` fires on success.
 */
export const contactSupport = createAsyncThunk(
  'user/contactSupport',
  async ({ payload, callBack }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: CONTACT,
        data: payload,
        contentType: 'multipart/form-data',
        processError: false,
      });

      processSuccessMessage('Request sent successfully!');
      if (typeof callBack === 'function') callBack();
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to send request',
      });
    }
  },
);