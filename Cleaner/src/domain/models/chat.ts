// src/domain/models/chat.ts
export interface ChatSender {
  id: number;
  name?: string;
  avatar?: string | null;
}

export interface ChatMessage {
  id?: string;
  message: string;
  /** 'text' | 'image' — server-side kind */
  type?: 'text' | 'image';
  sender_id: number;
  sender?: ChatSender;
  receiver?: ChatSender;
  created_at: string;
}