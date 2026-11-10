// Customer/src/state/actions/chats/getChats.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CHAT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getChat = createAsyncThunk<any>(
  'user/getChat',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client<{ clean?: { chats?: any[] } }>({
        method: 'GET',
        path: CHAT,
        processError: false,
      });
      return res.data?.clean?.chats?.reverse() ?? [];
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);