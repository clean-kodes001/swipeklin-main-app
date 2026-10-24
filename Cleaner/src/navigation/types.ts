// Cleaner/src/navigation/types.ts
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type TabParamList = {
  Home: undefined;
  ActiveClean: undefined;
  History: undefined;
  Payments: undefined;
  Profile: undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  ProfileInfo: undefined;
  EditProfile: { itemID: string; title: string };
  EditProfileOtp: { data: Record<string, unknown> };
  ChangePassword: undefined;
  Settings: undefined;
  ContactUs: undefined;
  ContactSupport: undefined;
  InviteFriends: undefined;
  DeleteAccount: undefined;
  UpdateDocuments: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  ActiveClean: undefined;
  Amend: { data: Record<string, unknown>; id: string; status: number };
  HistoryDetails: { data: Record<string, unknown> };
  PaymentDetails: { item: Record<string, unknown> };
  AccountInfo: undefined;
  ChatRoom: undefined;
  Rate: { id: string; status: number };
  ViewImages: { images: { uri: string }[]; type?: number; startIndex?: number };
};

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> =
  NativeStackScreenProps<ProfileStackParamList, T>;

export type MainStackScreenProps<T extends keyof MainStackParamList> =
  NativeStackScreenProps<MainStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<MainStackParamList>
>;