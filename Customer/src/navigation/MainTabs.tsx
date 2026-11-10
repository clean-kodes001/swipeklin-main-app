// Customer/src/navigation/MainTabs.tsx
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  MaterialCommunityIcons,
  FontAwesome5,
  Ionicons,
  MaterialIcons,
} from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '@theme';
import { useAppTranslation } from '../i18n';
import type { TabParamList } from './types';
import type { RootState } from '../state/slices/rootReducer';

import { authenticated } from '../state/actions/onboarding/authenticated';
import { getProfile } from '../state/actions/profile/getProfile';

import { useCleanSocket } from '../lib/socket/useCleanSocket';
import { useChatSocket } from '../lib/socket/useChatSocket';

import HomeScreen from '../components/Home/HomeScreen';
import BookingListScreen from '../components/Booking/BookingListScreen';
import HistoryListScreen from '../components/History/HistoryListScreen';
import PaymentsScreen from '../components/Payments/PaymentsScreen';
import ProfileStack from './ProfileStack';
import { getClean } from '../state/actions/dashboard/getClean';
import AmendGlobalSheet from '../components/Amend/AmendGlobalSheet';

import ProfileCompletionSheet from '../components/Profile/ProfileCompletionSheet';

const TAG = '[MainTabs]';
const log = (...args: any[]) => console.log(TAG, ...args);

const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS = {
  Home: (color: string, size: number) => (
    <MaterialCommunityIcons name="home" size={size} color={color} />
  ),
  Schedule: (color: string, size: number) => (
    <MaterialIcons name="event" size={size} color={color} />
  ),
  History: (color: string, size: number) => (
    <MaterialIcons name="history" size={size} color={color} />
  ),
  Payments: (color: string, size: number) => (
    <FontAwesome5 name="credit-card" size={size * 0.82} color={color} solid />
  ),
  Profile: (color: string, size: number) => (
    <Ionicons name="person" size={size} color={color} />
  ),
};

/* ─────────────── Profile completeness (derived from fields) ─────────────── */

export type MissingProfileField = {
  /** key used for i18n lookup */
  key: string;
  /** fallback English label shown if i18n missing */
  label: string;
  /** whether EditProfile can navigate to fix it */
  screen?: string;
};

const isNonEmpty = (v: any) =>
  v !== null &&
  v !== undefined &&
  !(typeof v === 'string' && v.trim() === '');

/**
 * Derive the list of missing fields. This intentionally ignores the backend
 * `profile` boolean — that flag goes `true` as soon as the user fills ONE
 * field, but real completeness requires the fields below.
 */
export function getMissingProfileFields(user: any): MissingProfileField[] {
  if (!user) return [];
  // Only customers are prompted
  if (Number(user.role_id) !== 1) return [];

  const missing: MissingProfileField[] = [];

  if (!isNonEmpty(user.first_name)) {
    missing.push({ key: 'first_name', label: 'First name', screen: 'EditProfile' });
  }
  if (!isNonEmpty(user.last_name)) {
    missing.push({ key: 'last_name', label: 'Last name', screen: 'EditProfile' });
  }
  if (!isNonEmpty(user.phone)) {
    missing.push({ key: 'phone', label: 'Phone number', screen: 'EditProfile' });
  }
  if (!isNonEmpty(user.dob)) {
    missing.push({ key: 'dob', label: 'Date of birth', screen: 'EditProfile' });
  }
  if (!isNonEmpty(user.gender_id) && !isNonEmpty(user.gender)) {
    missing.push({ key: 'gender', label: 'Gender', screen: 'EditProfile' });
  }

  // Address is considered present only if we have a real street line.
  if (!isNonEmpty(user.address)) {
    missing.push({ key: 'address', label: 'Home address', screen: 'EditProfile' });
  }


  // Real avatar: base64 blobs count as "no real avatar".
  const avatarIsUrl =
    typeof user.avatar === 'string' &&
    /^https?:\/\//i.test(user.avatar);
  if (!avatarIsUrl && !user.has_real_avatar) {
    missing.push({ key: 'avatar', label: 'Profile photo', screen: 'EditProfile' });
  }

  return missing;
}

export default function MainTabs({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<any>();
  const user = useSelector((s: RootState) => s.user.user);
  const cleanId = useSelector((s: RootState) => s.user.clean?.id ?? null);

  // ── Global Pusher subscriptions ────────────────────────────────
  useCleanSocket();
  useChatSocket(cleanId);

  // ── Fetch `authenticated` once per login ──────────────────────
  const authenticatedFetchedRef = useRef(false);
  useEffect(() => {
    if (authenticatedFetchedRef.current) return;
    authenticatedFetchedRef.current = true;
    log('dispatching authenticated()');
    dispatch(authenticated());
  }, [dispatch]);

  // ── Fetch clean once on cold start ────────────────────────────
  const bootstrappedCleanRef = useRef(false);
  useEffect(() => {
    if (bootstrappedCleanRef.current) return;
    bootstrappedCleanRef.current = true;
    log('cold-start getClean()');
    dispatch(getClean());
  }, [dispatch]);

  // ── Fetch a FRESH profile before deciding on the sheet ────────
  const [profileChecked, setProfileChecked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    log('fetching fresh profile before profile-completion check…');
    dispatch(getProfile())
      .unwrap()
      .then((u: any) => {
        if (cancelled) return;
        log('getProfile resolved', { id: u?.id });
      })
      .catch((e: any) => {
        if (cancelled) return;
        log('getProfile failed — not prompting', e?.message ?? e);
      })
      .finally(() => {
        if (!cancelled) setProfileChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  // ── Profile-completion bottom sheet (derived, always-on) ──────
  const [sheetVisible, setSheetVisible] = useState(false);
  const userId = user?.id;

  const missingFields = React.useMemo(
    () => getMissingProfileFields(user),
    [user],
  );
  const profileComplete = missingFields.length === 0;

  // Session latch — once shown, don't spam the same session after dismiss.
  // Resets on cold start (ref) and on logout (user becomes null).
  const shownThisSessionRef = useRef(false);
  useEffect(() => {
    if (!user) {
      shownThisSessionRef.current = false;
      setSheetVisible(false);
    }
  }, [user]);

  useEffect(() => {
    if (!profileChecked) return;
    if (!user) return;
    if (profileComplete) {
      setSheetVisible(false);
      return;
    }
    if (shownThisSessionRef.current) return;

    shownThisSessionRef.current = true;
    log('opening profile completion sheet', {
      userId,
      missing: missingFields.map(m => m.key),
    });
    setSheetVisible(true);
  }, [profileChecked, userId, profileComplete, user, missingFields]);

  // ── Sheet actions ─────────────────────────────────────────────

  const handleSkip = () => {
    setSheetVisible(false);
  };

  const handleComplete = () => {
    setSheetVisible(false);
    try {
      navigation.navigate('EditProfile', { screen: 'EditProfile' });
    } catch {
      try {
        navigation.navigate('EditProfile');
      } catch {
        // last resort — user can reach it manually from the Profile tab
      }
    }
  };

  return (
    <>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            height: 64 + insets.bottom,
            paddingTop: 8,
            paddingBottom: insets.bottom + 6,
            paddingHorizontal: 8,
            position: 'relative',
            elevation: 0,
          },
          tabBarItemStyle: {
            paddingVertical: 4,
            justifyContent: 'center',
            alignItems: 'center',
          },
          tabBarLabelStyle: {
            fontFamily: 'poppins-medium',
            fontSize: 10,
            lineHeight: 12,
            marginTop: 2,
            marginBottom: 0,
          },
          animation: 'shift',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 24,
                height: 24,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {TAB_ICONS[route.name as keyof typeof TAB_ICONS](
                color,
                focused ? 22 : 20,
              )}
            </View>
          ),
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{ tabBarLabel: t('home.title') }}
        />
        <Tab.Screen
          name="Schedule"
          component={BookingListScreen}
          options={{ tabBarLabel: t('booking.title') }}
        />
        <Tab.Screen
          name="History"
          component={HistoryListScreen}
          options={{ tabBarLabel: t('history.title') }}
        />
        <Tab.Screen
          name="Payments"
          component={PaymentsScreen}
          options={{ tabBarLabel: t('payments.title') }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileStack}
          options={{ tabBarLabel: t('profile.title') }}
        />
      </Tab.Navigator>

      <AmendGlobalSheet />

      <ProfileCompletionSheet
        visible={sheetVisible}
        onClose={handleSkip}
        onComplete={handleComplete}
        missingFields={missingFields}
      />
    </>
  );
}