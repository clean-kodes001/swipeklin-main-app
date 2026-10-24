// src/state/actions/history.ts
//
// Demo-only. Returns local mock data.

import { createAsyncThunk } from '@reduxjs/toolkit';
import { mockHistory } from '../../domain/mocks';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getHistory = createAsyncThunk('history/getAll', async () => {
  await sleep(300);
  // REAL API: const { data } = await Client({ method: 'GET', path: HISTORY });
  return mockHistory;
});

export const getOneHistory = createAsyncThunk(
  'history/getOne',
  async (id: string) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: `${HISTORY}/${id}` });
    return mockHistory.find((h) => h.clean.id === id) ?? null;
  },
);