// Customer/src/state/slices/chatSlice.ts
import { createSlice } from '@reduxjs/toolkit';

import { getChat } from '../actions/chats/getChats';
import { postChat } from '../actions/chats/postChat';

type Status = 'sending' | 'success' | 'failed' | null;

interface ChatState {
  chats: any[];
  pending: boolean;
  lastMessageStatus: Status;
  typingUser: string | null;
  error: string | null;
  success: boolean;
}

const initialState: ChatState = {
  chats: [],
  pending: false,
  lastMessageStatus: null,
  typingUser: null,
  error: null,
  success: false,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    clearRoom(state) {
      state.chats = [];
      state.lastMessageStatus = null;
    },
    setLastMessageStatus(state, action) {
      state.lastMessageStatus = action.payload;
    },
    setChats(state, action) {
      state.chats = action.payload ?? [];
    },
    setTypingUser(state, action) {
      state.typingUser = action.payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(getChat.pending, state => {
      state.pending = true;
    });
    builder.addCase(getChat.fulfilled, (state, action) => {
      state.chats = action.payload ?? [];
      state.pending = false;
      state.success = true;
    });
    builder.addCase(getChat.rejected, state => {
      state.pending = false;
    });

    builder.addCase(postChat.pending, state => {
      state.pending = true;
      state.lastMessageStatus = 'sending';
    });
    builder.addCase(postChat.fulfilled, state => {
      state.pending = false;
      state.lastMessageStatus = 'success';
    });
    builder.addCase(postChat.rejected, state => {
      state.pending = false;
      state.lastMessageStatus = 'failed';
    });
  },
});

export const { clearRoom, setLastMessageStatus, setChats, setTypingUser } =
  chatSlice.actions;
export default chatSlice.reducer;