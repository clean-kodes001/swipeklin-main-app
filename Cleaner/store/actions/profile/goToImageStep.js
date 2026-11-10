// Cleaner/store/actions/profile/goToImageStep.js
import { createAsyncThunk } from '@reduxjs/toolkit';

/**
 * Advance the onboarding progress stage and navigate. Purely a client-side
 * transition helper — no API call. Called from Step1's "Next".
 */
export const goToImageStep = createAsyncThunk(
  'user/goToImageStep',
  async ({ nextStage, navigation, nextPage }) => {
    if (nextPage && navigation) navigation.navigate(nextPage);
    return { nextStage };
  },
);