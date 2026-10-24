// src/state/actions/chat.ts
//
// Demo-only. Returns mock messages; POST is a no-op that simulates a send.

import { createAsyncThunk } from '@reduxjs/toolkit';
import { mockChat } from '../../domain/mocks';
import type { ChatMessage } from '../../domain/models/chat';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getChats = createAsyncThunk('chat/getAll', async () => {
  await sleep(250);
  // REAL API: const { data } = await Client({ method: 'GET', path: CHAT });
  return mockChat;
});

export const postChat = createAsyncThunk(
  'chat/send',
  async (_payload: { message: string }) => {
    await sleep(200);
    // REAL API: await Client({ method: 'POST', path: CHAT, data: payload, processError: false });
  },
);

export const postChatImage = createAsyncThunk(
  'chat/sendImage',
  async (_payload: { uri: string; name: string; type: string }) => {
    await sleep(400);
    // REAL API: const formData = new FormData(); ... await Client({ method: 'POST', path: CHAT, data: formData, contentType: 'multipart/form-data' });
  },
);