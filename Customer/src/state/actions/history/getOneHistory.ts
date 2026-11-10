// Customer/src/state/actions/history/getOneHistory.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../lib/api/client';
import { HISTORY } from '../../../lib/api/endpoints';
import type { AppDispatch } from '../../store';

export const getOneHistory = createAsyncThunk<
  any,
  string,
  { dispatch: AppDispatch; rejectValue: any }
>('history/getOneHistory', async (id, { rejectWithValue }) => {
  try {
    const res = await Client<any>({
      method: 'GET',
      path: `${HISTORY}/${id}`,
      processError: false,
    });

    const body = res?.data;

    // eslint-disable-next-line no-console
    console.log(
      '[getOneHistory] raw body =',
      JSON.stringify(body)?.slice(0, 500),
    );

    // Business-level error
    if (body?.status === 'error' || body?.message === 'History not found!') {
      return rejectWithValue({
        message: body?.message ?? 'History not found!',
        status: body?.status ?? 'error',
      });
    }

    // Try every plausible wrapper in order
    const candidates = [
      body?.histories,
      body?.history,
      body?.data,
      body,
    ];

    const record = candidates.find(
      (c) => c && typeof c === 'object' && !Array.isArray(c) && c.id,
    );

    if (!record) {
      // eslint-disable-next-line no-console
      console.warn(
        '[getOneHistory] no record found in body. keys:',
        body ? Object.keys(body) : null,
      );
      return rejectWithValue({ message: 'Empty response', status: 'error' });
    }

    return record;
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.warn('[getOneHistory] threw:', err?.response?.data ?? err);
    return rejectWithValue(err?.response?.data ?? { message: String(err) });
  }
});