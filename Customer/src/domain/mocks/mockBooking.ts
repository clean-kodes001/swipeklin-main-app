// src/domain/mocks/mockBooking.ts
import type { Booking } from '../models/booking';
import { mockCleanTypes } from './mockActiveClean';

const baseRooms = {
  bedrooms: 2,
  washrooms: 1,
  kitchens: 1,
  otherRooms: 0,
  livingRooms: 1,
  diningRooms: 1,
  laundryRooms: 0,
  officeRooms: 0,
};

const baseExtras = {
  refrigerators: 1,
  stoves: 1,
  dishWasher: 0,
  microwave: 1,
};

export const mockBookings: Booking[] = [
  {
    id: 'b_1001',
    status: 'confirmed',
    cleanType: mockCleanTypes[1],
    rooms: baseRooms,
    extras: baseExtras,
    address: '12 King St W, Toronto',
    scheduledFor: '2026-04-22T10:00:00.000Z',
    totalAmount: 145.0,
    currency: 'CAD',
    cleaner: {
      id: 'cl_9',
      firstName: 'Marie',
      lastName: 'Dubois',
      avatar: null,
      rating: 4.9,
      completedJobs: 214,
    },
    notes: 'Please focus on the kitchen.',
    createdAt: '2026-04-15T09:12:00.000Z',
  },
  {
    id: 'b_1002',
    status: 'confirmed',
    cleanType: mockCleanTypes[0],
    rooms: { ...baseRooms, bedrooms: 1, washrooms: 1, livingRooms: 0, diningRooms: 0 },
    extras: { ...baseExtras, refrigerators: 0, stoves: 0, microwave: 0 },
    address: '12 King St W, Toronto',
    scheduledFor: '2026-04-29T09:00:00.000Z',
    totalAmount: 89.0,
    currency: 'CAD',
    cleaner: null,
    createdAt: '2026-04-15T09:12:00.000Z',
  },
  {
    id: 'b_1003',
    status: 'pending',
    cleanType: mockCleanTypes[2],
    rooms: baseRooms,
    extras: baseExtras,
    address: '12 King St W, Toronto',
    scheduledFor: '2026-05-06T14:00:00.000Z',
    totalAmount: 210.0,
    currency: 'CAD',
    cleaner: null,
    createdAt: '2026-04-18T16:40:00.000Z',
  },
];

export const findMockBooking = (id: string) =>
  mockBookings.find((b) => b.id === id);