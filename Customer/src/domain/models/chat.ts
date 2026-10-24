// src/domain/models/chat.ts
export interface ChatMessage {
  id: string;
  text: string;
  imageUri?: string;
  senderId: string; // 'me' or cleaner id
  senderName: string;
  createdAt: string;
  status?: 'sending' | 'sent' | 'failed';
}