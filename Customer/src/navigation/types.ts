// src/navigation/types.ts
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

// ── Root ──────────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Splash: undefined;
  Onboard: undefined;
  Auth: undefined;
  Main: undefined;
};

// ── Auth ──────────────────────────────────────────────────────────────────
export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  CreateOptions: undefined;
  SignupEmail: undefined;
  VerifyOtp: { email: string };
  CreatePassword: { email: string };
  ProfilePhoto: { signupData: SignupPayload };
  ProfileDetails: { signupData: SignupPayload };
  Congratulations: undefined;
};

export interface SignupPayload {
  email: string;
  password?: string;
  referral_code?: string;
  consent?: boolean;
  photoUri?: string | null;
  first_name?: string;
  other_name?: string;
  last_name?: string;
  phone?: string;
  country_code?: string;
  province?: string;
  city?: string;
  address?: string;
  postal_code?: string;
  gender?: 'Male' | 'Female' | 'Other';
  dob?: string;
}

// ── Tabs ──────────────────────────────────────────────────────────────────
export type TabParamList = {
  Home: undefined;
  Schedule: undefined;
  History: undefined;
  Payments: undefined;
  Profile: undefined;
};

// ── Main stack (modals + details pushed above tabs) ──────────────────────
export type MainStackParamList = {
  Tabs: undefined;
  BookingDetails: { bookingId: string };
  EditBooking: { bookingId: string };
  HistoryDetails: { bookingId: string };   // ← add this
  ActiveClean: { bookingId: string };
  ChatRoom: { bookingId: string };
  Rating: { bookingId: string };
  PaymentDetails: { paymentId: string };
  PaymentMethod: undefined;
  // ...any other routes
};
// ── Screen prop helpers ──────────────────────────────────────────────────
export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type MainStackScreenProps<T extends keyof MainStackParamList> =
  NativeStackScreenProps<MainStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<MainStackParamList>
>;