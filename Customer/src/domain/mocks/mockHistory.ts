// src/domain/mocks/mockHistory.ts
import type { Booking } from '../models/booking';
import { mockCleanTypes } from './mockActiveClean';

export const mockHistory: Booking[] = [
  {
    id: 'h_2001',
    status: 'completed',
    cleanType: mockCleanTypes[1],
    rooms: {
      bedrooms: 2,
      washrooms: 1,
      kitchens: 1,
      otherRooms: 0,
      livingRooms: 1,
      diningRooms: 1,
      laundryRooms: 0,
      officeRooms: 0,
    },
    extras: { refrigerators: 1, stoves: 1, dishWasher: 0, microwave: 1 },
    address: '12 King St W, Toronto',
    scheduledFor: '2026-03-20T10:00:00.000Z',
    totalAmount: 145,
    currency: 'CAD',
    cleaner: {
      id: 'cl_9',
      firstName: 'Marie',
      lastName: 'Dubois',
      avatar: null,
      rating: 5,
      completedJobs: 214,
    },
    createdAt: '2026-03-15T08:00:00.000Z',
  },
  {
    id: 'h_2002',
    status: 'cancelled',
    cleanType: mockCleanTypes[0],
    rooms: {
      bedrooms: 1,
      washrooms: 1,
      kitchens: 1,
      otherRooms: 0,
      livingRooms: 0,
      diningRooms: 0,
      laundryRooms: 0,
      officeRooms: 0,
    },
    extras: { refrigerators: 0, stoves: 0, dishWasher: 0, microwave: 0 },
    address: '12 King St W, Toronto',
    scheduledFor: '2026-03-05T09:00:00.000Z',
    totalAmount: 89,
    currency: 'CAD',
    cleaner: null,
    createdAt: '2026-03-01T10:00:00.000Z',
  },
];