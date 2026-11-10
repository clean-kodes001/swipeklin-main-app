// Cleaner/store/actions/dashboard/uploadPropertyImages.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROPERTY_IMAGES } from '../../../config/apis';
import { Client } from '../../../config/client';
import { markPhotoUnavailable } from '../../reducer/userSlice';

/**
 * Upload one property photo. Called with a FormData body pre-built by
 * CleanDeepDetails.jsx (image + status + images_time + optional lat/lng).
 *
 * The thunk is expected to fail silently per-photo so a single failure
 * doesn't blow up the whole screen — the local `photoUploads` map tracks
 * per-file status ('uploading' | 'failed' | 'saved').
 */
export const uploadPropertyImages = createAsyncThunk(
  'user/uploadPropertyImages',
  async ({ data, localId, uri, capturePosition }, { dispatch, rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: PROPERTY_IMAGES,
        data,
        contentType: 'multipart/form-data',
        processError: false,
      });

      return {
        localId,
        uri,
        capturePosition,
        clean: response?.data?.clean ?? null,
      };
    } catch (error) {
      // Server rejected the file — mark it as unavailable so the UI can show
      // a "retake" prompt rather than silently dropping it.
      const isSizeError =
        error?.response?.status === 413 ||
        /size|too large|max/i.test(error?.response?.data?.message ?? '');
      if (isSizeError) {
        dispatch(markPhotoUnavailable(localId));
      }
      return rejectWithValue({
        localId,
        uri,
        capturePosition,
        message: error?.response?.data?.message ?? error?.message ?? 'Upload failed',
      });
    }
  },
);