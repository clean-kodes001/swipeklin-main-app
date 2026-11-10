// Customer/src/state/actions/dashboard/getClean.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../lib/api/client';
import { CLEAN } from '../../../lib/api/endpoints';

const TAG = '[getClean]';

export interface GetCleanResult {
  clean: any | null;
  unread_chat_count: number;
  server_time: string | null;
}

export const getClean = createAsyncThunk<GetCleanResult>(
  'user/getClean',
  async (_, { rejectWithValue }) => {
    try {
     // console.log(TAG, '▶ fetch — GET', CLEAN);

      const res = await Client<any>({
        method: 'GET',
        path: CLEAN,
        processError: false,
      });

      const body = res?.data ?? {};
      const clean = body.clean ?? null;
      const unread = Number(body.unread_chat_count ?? 0);
      // The backend does not send `server_time` in the body; the HTTP Date
      // header is the only server clock we have. Fall back to a body field
      // if a future backend adds it.
      const server_time =
        res?.headers?.date ?? body.server_time ?? null;


      return {
        clean,
        unread_chat_count: unread,
        server_time,
      };
    } catch (err: any) {
      console.warn(
        TAG,
        '✖ error',
        err?.response?.status,
        err?.response?.data ?? err?.message ?? err,
      );
      return rejectWithValue(err?.response?.data ?? err);
    }
  },
);