// Cleaner/navigation/types.ts
import type { NavigatorScreenParams } from '@react-navigation/native';

// ── Auth stack (login/signup/forgot) ──────────────────────────────
export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignupEmail: { role?: 'customer' | 'cleaner' } | undefined;
  VerifyOtp: { email: string; marketing?: boolean };
  CreatePassword: { email: string; otp: string; marketing?: boolean };
  ForgotPassword: undefined;
  ForgotPasswordOtp: { email: string };
  ResetPassword: { email: string; otp: string };
};

// ── Main stack (post-signup onboarding + dashboard) ───────────────
export type MainStackParamList = {
  step1: undefined;
  step2: undefined;
  step3: undefined;
  step4: undefined;
  step5: undefined;
  successInfo: undefined;
  pendingReview: undefined;

  Tabs: NavigatorScreenParams<MainTabsParamList>;

  profile: undefined;
  profileinfo: undefined;
  editprofileinfo: { itemID: string; title: string };
  editprofileotp: { data: any };
  documentupload: undefined;
  contactsupport: undefined;
  contactus: undefined;
  invitefriends: undefined;
  myaccount: undefined;
  historydetails: { data: any };
  amend: { data: any; id: number; status: number };
  rate: { id: number; status: number };
  logs: undefined;
  viewimages: { images: { uri: string }[]; type?: number; startIndex?: number };
  chatroom: undefined;
};

// ── Tabs inside Dashboard ─────────────────────────────────────────
export type MainTabsParamList = {
  Home: undefined;
  ActiveClean: undefined;
  History: undefined;
  Payments: undefined;
  Profile: undefined;
};

// ── Root (auth gate) ──────────────────────────────────────────────
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainStackParamList>;
};