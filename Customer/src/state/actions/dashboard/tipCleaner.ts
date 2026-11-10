// Customer/src/state/actions/dashboard/tipCleaner.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../lib/api/client';

export const tipCleaner = createAsyncThunk<
  {},
  { cleanId: string; tipPercentage: number }
>('user/tipCleaner', async ({ cleanId, tipPercentage }, { rejectWithValue }) => {
  try {
    await Client({
      method: 'POST',
      path: `clean/${cleanId}/tip`,
      data: { tip_percentage: tipPercentage },
      processError: false,
    });
    return {};
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});