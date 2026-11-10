// Cleaner/store/actions/dashboard/postLocationSample.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../config/client';

/**
 * Job-site monitoring heartbeat. Sends one GPS sample to the backend during
 * an active clean so the server can validate presence. `id` is the Cleaner
 * assignment id (acceptedCleanRequest.id).
 *
 * `source` values used by callers:
 *   'heartbeat'       – periodic sample while arrived / cleaning
 *   'foreground'      – fresh fix on app foreground
 *   'permission_lost' – fix unavailable (backend flags separately)
 *   'status_change'   – arrives/starts/ends
 */
export const postLocationSample = createAsyncThunk(
  'user/postLocationSample',
  async (
    { id, lat, lng, accuracy_m, source },
    { rejectWithValue },
  ) => {
    try {
      const response = await Client({
        method: 'POST',
        path: `clean/${id}/location-sample`,
        data: { lat, lng, accuracy_m, source },
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to send location sample',
      });
    }
  },
);