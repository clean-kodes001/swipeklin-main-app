// src/domain/mocks/mockUser.ts
import type { User } from '../models/user';

export const mockUser: User = {
  id: 'u_1',
  firstName: 'Ada',
  lastName: 'Okafor',
  email: 'ada@example.com',
  phone: '+1 416 555 0187',
  avatar: null,
  countryCode: 'CA',
  address: '12 King St W',
  city: 'Toronto',
  province: 'Ontario',
  postalCode: 'M5H 1A1',
  gender: 'Female',
  dob: '1992-06-14',
  rating: 4.9,
};