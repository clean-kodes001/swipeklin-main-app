// Cleaner/store/reducer/chatSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { getChat } from '../actions/chats/getChats';
import { postChat } from '../actions/chats/postChat';

const initialState = {
  chats: [],
  pending: false,
  lastMessageStatus: 'sent',
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setChats: (state, action) => {
      state.chats = Array.isArray(action.payload) ? action.payload : [];
    },
    pushChat: (state, action) => {
      state.chats.push(action.payload);
    },
    setLastMessageStatus: (state, action) => {
      state.lastMessageStatus = action.payload ?? 'sent';
    },
    clearRoom: (state) => {
      state.chats = [];
      state.lastMessageStatus = 'sent';
      state.pending = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getChat.pending, (state) => {
        state.pending = true;
      })
      .addCase(getChat.fulfilled, (state, action) => {
        state.pending = false;
        state.chats = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(getChat.rejected, (state) => {
        state.pending = false;
      })
      .addCase(postChat.pending, (state) => {
        state.pending = true;
        state.lastMessageStatus = 'sending';
      })
      .addCase(postChat.fulfilled, (state) => {
        state.pending = false;
        state.lastMessageStatus = 'sent';
      })
      .addCase(postChat.rejected, (state) => {
        state.pending = false;
        state.lastMessageStatus = 'failed';
      });
  },
});

export const { setChats, pushChat, setLastMessageStatus, clearRoom } = chatSlice.actions;
export default chatSlice.reducer;