// src/domain/models/user.ts
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar?: string | null;
  countryCode: string;
  address?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  gender?: 'Male' | 'Female' | 'Other';
  dob?: string;
  rating?: number;
}