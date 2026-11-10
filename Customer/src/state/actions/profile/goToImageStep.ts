// Customer/src/state/actions/profile/goToImageStep.ts
import { createAsyncThunk } from '@reduxjs/toolkit';

export const goToImageStep = createAsyncThunk<
  { nextStage: number },
  { nextStage: number; navigation: any; nextPage: string }
>('user/goToImageStep', async ({ nextStage, navigation, nextPage }) => {
  navigation.navigate(nextPage);
  return { nextStage };
});