// Cleaner/store/actions/profile/getOnboardingStatus.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ONBOARDING_STATUS } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetch the current onboarding / admin-review status. Consumed by
 * RootNavigator, Step3, Step4, Step5, PendingReview, SuccessMessage.
 * Returns the raw payload (with `.onboarding_status`, `.profile_data`,
 * `.document_data`, `.can_access_app`, `.training_status`).
 */
export const getOnboardingStatus = createAsyncThunk(
  'user/getOnboardingStatus',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: ONBOARDING_STATUS,
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load onboarding status',
      });
    }
  },
);