// src/state/slices/chatSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ChatMessage } from '../../domain/models/chat';

/**
 * Per-message send status:
 *   - 'sending' → message is optimistically added to the list, upload in flight
 *   - 'success' → server confirmed
 *   - 'failed'  → server rejected / network failed, user can retry
 */
export type MessageStatus = 'sending' | 'success' | 'failed';

interface ChatState {
  /** All messages in the currently-open chat room. */
  chats: ChatMessage[];

  /** True while a send is in flight (drives the "sending…" indicator). */
  pending: boolean;

  /**
   * Status of the LAST message the cleaner sent.
   * The old code used this to show a small retry / spinner under the
   * bottom-most outgoing bubble. Mirrors that behaviour.
   */
  lastMessageStatus: MessageStatus | null;

  /** Name of the person currently typing (used by the "X is typing…" label). */
  typingUser: string | null;
}

const initialState: ChatState = {
  chats: [],
  pending: false,
  lastMessageStatus: null,
  typingUser: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    // ── List ────────────────────────────────────────────
    /** Replace the whole list (fresh load, or broadcast payload). */
    setChats(state, action: PayloadAction<ChatMessage[]>) {
      state.chats = action.payload;
    },

    /** Append one message (send, or incoming broadcast). */
    appendChat(state, action: PayloadAction<ChatMessage>) {
      state.chats.push(action.payload);
    },

    /**
     * Replace a message by id — used to flip a failed/sending message into
     * success once the server confirms, without re-sending the whole list.
     */
    updateChat(state, action: PayloadAction<ChatMessage>) {
      const idx = state.chats.findIndex((m) => m.id === action.payload.id);
      if (idx >= 0) state.chats[idx] = action.payload;
    },

    // ── Send state ──────────────────────────────────────
    setPending(state, action: PayloadAction<boolean>) {
      state.pending = action.payload;
    },

    setLastMessageStatus(state, action: PayloadAction<MessageStatus | null>) {
      state.lastMessageStatus = action.payload;
    },

    // ── Typing indicator ────────────────────────────────
    setTypingUser(state, action: PayloadAction<string | null>) {
      state.typingUser = action.payload;
    },

    // ── Reset ───────────────────────────────────────────
    /** Called when the chat room unmounts, or on logout. */
    clearRoom(state) {
      state.chats = [];
      state.pending = false;
      state.lastMessageStatus = null;
      state.typingUser = null;
    },
  },
});

export const {
  setChats,
  appendChat,
  updateChat,
  setPending,
  setLastMessageStatus,
  setTypingUser,
  clearRoom,
} = chatSlice.actions;

export default chatSlice.reducer;