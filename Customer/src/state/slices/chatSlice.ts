// src/state/slices/chatSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ChatMessage } from '../../domain/models/chat';

interface ChatState {
  messagesByClean: Record<string, ChatMessage[]>;
  typingUser: string | null;
}

const initialState: ChatState = { messagesByClean: {}, typingUser: null };

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    appendMessage(
      state,
      action: PayloadAction<{ cleanId: string; message: ChatMessage }>
    ) {
      const { cleanId, message } = action.payload;
      if (!state.messagesByClean[cleanId]) state.messagesByClean[cleanId] = [];
      state.messagesByClean[cleanId].push(message);
    },
    setMessages(
      state,
      action: PayloadAction<{ cleanId: string; messages: ChatMessage[] }>
    ) {
      state.messagesByClean[action.payload.cleanId] = action.payload.messages;
    },
    setTypingUser(state, action: PayloadAction<string | null>) {
      state.typingUser = action.payload;
    },
  },
});

export const { appendMessage, setMessages, setTypingUser } = chatSlice.actions;
export default chatSlice.reducer;