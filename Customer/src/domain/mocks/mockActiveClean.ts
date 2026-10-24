// src/domain/mocks/mockActiveClean.ts
import type { ActiveClean, CleanType, Cleaner } from '../models/clean';

export const mockCleanTypes: CleanType[] = [
  {
    id: 1,
    name: 'Standard Clean',
    description: 'General cleaning of your home.',
    basePrice: 65,
    perRoomPrice: 12,
  },
  {
    id: 2,
    name: 'Deep Clean',
    description: 'Detailed cleaning including appliances and baseboards.',
    basePrice: 120,
    perRoomPrice: 18,
  },
  {
    id: 3,
    name: 'Move-in & Move-out',
    description: 'Thorough clean for moving transitions.',
    basePrice: 180,
    perRoomPrice: 22,
  },
];

export const mockCleaners: Cleaner[] = [
  {
    id: 'cl_9',
    firstName: 'Marie',
    lastName: 'Dubois',
    avatar: null,
    rating: 4.9,
    completedJobs: 214,
    phone: '+1 416 555 0100',
  },
  {
    id: 'cl_10',
    firstName: 'Chidi',
    lastName: 'Eze',
    avatar: null,
    rating: 4.7,
    completedJobs: 98,
    phone: '+1 416 555 0155',
  },
];

export const mockActiveClean: ActiveClean = {
  id: 'c_5001',
  status: 'searching',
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
  cleaner: null,
  address: '12 King St W, Toronto',
  latitude: 43.6489,
  longitude: -79.3816,
  scheduledFor: '2026-04-20T15:00:00.000Z',
  totalAmount: 145,
  currency: 'CAD',
};