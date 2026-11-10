// Customer/src/state/actions/chats/postChat.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CHAT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  payload?: { message: string };
  image?: any;
  callBack?: () => void;
}

export const postChat = createAsyncThunk<any, Args>(
  'user/postChat',
  async ({ payload, image, callBack }, { rejectWithValue }) => {
    try {
      if (image) {
        const formData = new FormData();
        formData.append('image', image);
        await Client({
          method: 'POST',
          path: CHAT,
          data: formData,
          contentType: 'multipart/form-data',
          processError: false,
        });
        callBack?.();
        return {};
      }
      const res = await Client({
        method: 'POST',
        path: CHAT,
        data: payload,
        processError: false,
      });
      callBack?.();
      return res.data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);