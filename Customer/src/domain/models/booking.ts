// src/domain/models/booking.ts
import { CleanType, CleanRooms, CleanExtras, CleanStatus } from './clean';
import { Cleaner } from './clean';

export interface Booking {
  id: string;
  status: CleanStatus | 'pending' | 'confirmed';
  cleanType: CleanType;
  rooms: CleanRooms;
  extras: CleanExtras;
  address: string;
  scheduledFor: string;
  totalAmount: number;
  currency: string;
  cleaner?: Cleaner | null;
  notes?: string;
  createdAt: string;
}