// src/state/actions/user.ts
//
// Demo-only. No-op helpers for the current demo.

import { createAsyncThunk } from '@reduxjs/toolkit';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getPaginatedItems = createAsyncThunk(
  'user/getPaginatedItems',
  async (_fullPath: string) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', fullPath });
    return { data: [] as unknown[], next_page_url: null };
  },
);

export const search = createAsyncThunk(
  'user/search',
  async (_fullPath: string) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', fullPath });
    return { data: [] as unknown[] };
  },
);