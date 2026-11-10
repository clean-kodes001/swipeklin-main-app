// Customer/src/navigation/types.ts
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type RootStackParamList = {
  Splash: undefined;
  Onboard: undefined;
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  CreateOptions: undefined;
  SignupEmail: { role?: 'customer' | 'cleaner' } | undefined;
  VerifyOtp: { email: string; marketing?: boolean };
  CreatePassword: { email: string; otp: string; marketing?: boolean };
  ProfilePhoto: { signupData: SignupPayload };
  ProfileDetails: { signupData: SignupPayload };
};

export interface SignupPayload {
  email: string;
  otp?: string;
  password?: string;
  password_confirmation?: string;
  referral_code?: string;
  consent?: boolean;
  marketing?: boolean;
  device_name?: string;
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
  gender_id?: number;
  dob?: string;
  country_id?: number;
  state_id?: number;
  city_id?: number;
}

export type TabParamList = {
  Home: undefined;
  Schedule: undefined;
  History: undefined;
  Payments: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  BookingDetails: { bookingId: string };
  EditBooking: { bookingId: string };
  HistoryDetails: { bookingId: string };
  ActiveClean: { bookingId: string };
  ChatRoom: { bookingId: string };
  Rating: { bookingId: string; status?: number };
  PaymentDetails: { paymentId: string };
  PaymentMethod: undefined;
};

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