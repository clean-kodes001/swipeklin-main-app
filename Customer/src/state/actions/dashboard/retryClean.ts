// Customer/src/state/actions/dashboard/retryClean.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REQUEST_CLEANER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  cleanId: string;
  navigation?: any;
  callBack?: (payload: any) => void;
}

export const retryClean = createAsyncThunk<any, Args>(
  'user/retryClean',
  async ({ cleanId, navigation, callBack }, { rejectWithValue }) => {
    try {
      const res = await Client<any>({
        method: 'POST',
        path: `${REQUEST_CLEANER}/${cleanId}/retry`,
        data: {},
        processError: false,
      });
      if (res.data?.payment?.status === 'pending') {
        callBack?.(res.data);
      } else {
        callBack?.(res.data?.clean);
      }
      return res.data?.clean;
    } catch (error: any) {
      if (error?.response?.data?.message === 'Please add a card in your profile to continue') {
        navigation?.navigate?.('paymentmethod');
      }
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);