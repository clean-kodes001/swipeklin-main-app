// src/domain/models/clean.ts
export type CleanTypeId = 1 | 2 | 3;

export interface CleanType {
  id: CleanTypeId;
  name: string;
  description: string;
  basePrice: number;
  perRoomPrice: number;
}

export interface CleanExtras {
  refrigerators: number;
  stoves: number;
  dishWasher: number;
  microwave: number;
}

export interface CleanRooms {
  bedrooms: number;
  washrooms: number;
  kitchens: number;
  otherRooms: number;
  livingRooms: number;
  diningRooms: number;
  laundryRooms: number;
  officeRooms: number;
}

export type CleanStatus =
  | 'searching'
  | 'accepted'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Cleaner {
  id: string;
  firstName: string;
  lastName: string;
  avatar?: string | null;
  rating: number;
  completedJobs: number;
  phone?: string;
}

export interface ActiveClean {
  id: string;
  status: CleanStatus;
  cleanType: CleanType;
  rooms: CleanRooms;
  extras: CleanExtras;
  cleaner?: Cleaner | null;
  address: string;
  latitude: number;
  longitude: number;
  cleanerLatitude?: number;
  cleanerLongitude?: number;
  etaMinutes?: number;
  distanceKm?: number;
  scheduledFor: string;
  totalAmount: number;
  currency: string;
  notes?: string;
}