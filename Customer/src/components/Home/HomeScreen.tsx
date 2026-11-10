// Customer/src/components/Home/HomeScreen.tsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Animated as RNAnimated,
  AppState,
  ActivityIndicator,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Modal,
  Pressable,
  useColorScheme,
  useWindowDimensions,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MapView, {
  Marker,
  MarkerAnimated,
  AnimatedRegion,
  PROVIDER_GOOGLE,
} from 'react-native-maps';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useStripe } from '@stripe/stripe-react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Avatar, Button, Text } from '@ui';
import type { MainStackParamList } from '../../navigation/types';
import type { CleanExtras, CleanRooms, CleanType } from '../../domain/models/clean';
import { getActiveCleaner } from '../../lib/activeCleaner';
import { formatDateOnly, combineDateAndTime } from '../../lib/format';
import { Client } from '../../lib/api/client';
import MapViewDirections from 'react-native-maps-directions';
import { selectCleanerOrigin } from '../../lib/distanceDisplay';
import {
  APPLY_REFERRAL,
  CALCULATE_PRICE,
  GOOGLE_MAPS_APIKEY,
  PAYMENT_SHEET_SETUP,
  REMOVE_REFERRAL,
} from '../../lib/api/endpoints';
import { processError } from '../../lib/feedback/processError';
import { cleanCalculate } from '../../state/actions/dashboard/cleanCalculate';
import { clean } from '../../state/actions/dashboard/clean';
import { cancelClean } from '../../state/actions/dashboard/cancelClean';
import { contactMe } from '../../state/actions/dashboard/contactMe';
import { endClean } from '../../state/actions/dashboard/endClean';
import { getClean } from '../../state/actions/dashboard/getClean';
import { retryClean } from '../../state/actions/dashboard/retryClean';
import { acceptAmend } from '../../state/actions/dashboard/acceptAmend';
import { declineAmend } from '../../state/actions/dashboard/declineAmend';
import { tipCleaner } from '../../state/actions/dashboard/tipCleaner';
import {
  setMessageCount,
  clearCleanRequest,
  clearPendingRatings,
  setPendingRatingFromNotification,
} from '../../state/slices/userSlice';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';

import { BottomSheet, BottomSheetHandle } from '../Shared/BottomSheet';
import AddressModal, { PickedAddress } from './AddressModal';
import { HomeSheet, AmendDiff, FrequencyValue } from './HomeSheet';
import { ServicePickerModal, SchedulePickerModal, NoCleanerModal } from './HomeModals';
import TipModal from './TipModal';
import type { AppliedPromo } from './PromoCodeBlock';
import type { TimeValue } from '../../ui/pickers/TimePicker';

/* ───────────────────────── Persisted search state keys ───────────────────────── */

const SEARCH_STARTED_KEY = 'swipeklin.searchStartedAt.v1';
const SEARCH_CLEANID_KEY = 'swipeklin.searchCleanId.v1';
const NOCLEANER_DISMISSED_KEY = 'swipeklin.noCleanerDismissed.v1';
const BOOKING_FORM_KEY = 'swipeklin.bookingForm.v1';

/* ───────────────────────── Time helpers ───────────────────────── */

const to24hTimeString = (tv: TimeValue): string | undefined => {
  if (!tv) return undefined;
  const rawHour = Number(tv.hour);
  const rawMin = Number(tv.minute);
  if (!Number.isFinite(rawHour) || !Number.isFinite(rawMin)) return undefined;
  let h = rawHour % 12;
  if (tv.ampm === 'PM') h += 12;
  const m = Math.max(0, Math.min(59, Math.floor(rawMin)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const RECURRING_LABELS: Record<string, string> = {
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
  quarterly: 'Every 3 months',
  semiannual: 'Every 6 months',
  annual: 'Yearly',
};

const unwrapClean = (res: any): any => {
  if (!res) return null;
  return (
    res?.clean ??
    res?.data?.clean ??
    res?.data?.data?.clean ??
    res?.subscription?.clean ??
    res?.data?.subscription?.clean ??
    res
  );
};

/* ───────────────────────── Report Issue modal ───────────────────────── */

const ReportIssueModal: React.FC<{
  visible: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}> = ({ visible, submitting, onClose, onSubmit }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= 3 && !submitting;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!submitting) onClose();
      }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center',
          paddingHorizontal: spacing.lg,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            marginTop: '-20%',
            borderRadius: 20,
            padding: spacing.lg,
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 4,
            }}
          >
            {t('home.report.title', { defaultValue: 'Report an issue' })}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: colors.textMuted,
              marginBottom: spacing.md,
            }}
          >
            {t('home.report.subtitle', {
              defaultValue:
                'Tell us what went wrong. The clean will be cancelled and our team will follow up.',
            })}
          </Text>

          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder={t('home.report.placeholder', {
              defaultValue: 'Describe the issue (required)',
            })}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
            editable={!submitting}
            style={{
              minHeight: 110,
              borderRadius: radius.md ?? 12,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 14,
              color: colors.textPrimary,
              backgroundColor: colors.background,
              textAlignVertical: 'top',
            }}
          />
          <Text
            style={{
              fontSize: 11,
              color: colors.textMuted,
              textAlign: 'right',
              marginTop: 4,
            }}
          >
            {trimmed.length}/500
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <Button
              label={t('common.cancel', { defaultValue: 'Cancel' })}
              onPress={onClose}
              disabled={submitting}
              variant="outline"
              style={{
                flex: 1,
                height: 46,
                backgroundColor: colors.surfaceMuted ?? '#E5E7EB',
                borderRadius: radius.md ?? 12,
              }}
            />
            <Button
              label={t('home.report.submit', { defaultValue: 'Submit' })}
              onPress={() => {
                if (!canSubmit) return;
                onSubmit(trimmed);
              }}
              loading={submitting}
              disabled={!canSubmit}
              variant="primary"
              style={{
                flex: 1,
                height: 46,
                backgroundColor: '#F59E0B',
                borderRadius: radius.md ?? 12,
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

/* ───────────────────────── Global loading overlay ───────────────────────── */

const LoadingOverlay: React.FC<{ visible: boolean; message?: string }> = ({
  visible,
  message,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useAppTranslation();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            paddingVertical: spacing.lg,
            paddingHorizontal: spacing.xl,
            alignItems: 'center',
            gap: spacing.sm,
            minWidth: 160,
          }}
        >
          <ActivityIndicator size="large" color={colors.primary} />
          <Text
            style={{
              fontSize: 13,
              fontWeight: '600',
              color: colors.textPrimary,
              textAlign: 'center',
              marginTop: 4,
            }}
          >
            {message ?? t('common.processing', { defaultValue: 'Please wait…' })}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

type Nav = NativeStackNavigationProp<MainStackParamList>;

const DEFAULT_REGION = {
  latitude: 43.6489,
  longitude: -79.3816,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

const GOOGLE_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
];

const MIN_SNAP_PCT = 50;
const MAX_SNAP_PCT = 90;
const BASE_EXTRA_BUFFER = 260;
const PROMO_EXTRA_BUFFER = 60;
const SEARCH_EXTRA_BUFFER = 67;
const ESTIMATE_DEBOUNCE_MS = 400;
const SEARCH_TIMEOUT_S = 300;
const AMEND_TIMEOUT_S = 60;
const LOCATION_FIX_TIMEOUT_MS = 8000;

const MAX_TRACKING_ZOOM = 15;
const MIN_TRACKING_DELTA = 0.004;

const ENDED_STATUSES = [5, 6, 7, 9, 10, 12];
const RATING_STATUSES = [7, 10];

const CLEANER_ASSIGNED_STORAGE_KEY = 'swipeklin.cleanerWasAssigned.v1';

const DUPLICATE_GUARD_MS = 10_000;

const CLEAN_DEAD_GRACE_MS = 30_000;

/** Anything older than this is almost certainly over, no matter what the client cache says. */
const MAX_CLEAN_AGE_MS = 6 * 60 * 60 * 1000;

function isCleanDead(cleanData: any, nowMs: number = Date.now()): boolean {
  if (!cleanData) return false;
  const status = Number(cleanData?.status ?? 0);
  if (ENDED_STATUSES.includes(status)) return true;
  const startedRaw =
    cleanData?.search_started_at ??
    cleanData?.created_at ??
    cleanData?.updated_at ??
    null;
  if (!startedRaw) return false;
  const startedAt = new Date(startedRaw).getTime();
  if (!Number.isFinite(startedAt)) return false;
  return nowMs - startedAt > SEARCH_TIMEOUT_S * 1000 + CLEAN_DEAD_GRACE_MS;
}

const ROOM_API_MAP: Record<keyof CleanRooms, string> = {
  bedrooms: 'bedrooms',
  washrooms: 'washrooms',
  kitchens: 'kitchens',
  otherRooms: 'otherrooms',
  livingRooms: 'livingrooms',
  diningRooms: 'dinningrooms',
  laundryRooms: 'laundryrooms',
  officeRooms: 'officerooms',
};

const EXTRA_API_MAP: Record<keyof CleanExtras, string> = {
  refrigerators: 'refridgerator',
  stoves: 'stove',
  dishWasher: 'dish_washer',
  microwave: 'microwave',
};

const TYPE_PRESETS: Record<number, { rooms: CleanRooms; extras: CleanExtras }> = {
  1: {
    rooms: {
      bedrooms: 1,
      washrooms: 1,
      kitchens: 0,
      otherRooms: 0,
      livingRooms: 0,
      diningRooms: 0,
      laundryRooms: 0,
      officeRooms: 0,
    },
    extras: { refrigerators: 0, stoves: 0, dishWasher: 0, microwave: 0 },
  },
  2: {
    rooms: {
      bedrooms: 1,
      washrooms: 1,
      kitchens: 0,
      otherRooms: 0,
      livingRooms: 0,
      diningRooms: 0,
      laundryRooms: 0,
      officeRooms: 0,
    },
    extras: { refrigerators: 0, stoves: 1, dishWasher: 1, microwave: 1 },
  },
  3: {
    rooms: {
      bedrooms: 1,
      washrooms: 1,
      kitchens: 0,
      otherRooms: 0,
      livingRooms: 0,
      diningRooms: 0,
      laundryRooms: 0,
      officeRooms: 0,
    },
    extras: { refrigerators: 0, stoves: 1, dishWasher: 0, microwave: 1 },
  },
};

const INITIAL_ROOMS: CleanRooms = {
  bedrooms: 1,
  washrooms: 1,
  kitchens: 0,
  otherRooms: 0,
  livingRooms: 0,
  diningRooms: 0,
  laundryRooms: 0,
  officeRooms: 0,
};

const INITIAL_EXTRAS: CleanExtras = {
  refrigerators: 0,
  stoves: 0,
  dishWasher: 0,
  microwave: 0,
};

const clampRooms = (r: CleanRooms): CleanRooms => ({
  bedrooms: Math.max(1, Number(r.bedrooms ?? 1)),
  washrooms: Math.max(1, Number(r.washrooms ?? 1)),
  kitchens: Math.max(0, Number(r.kitchens ?? 0)),
  otherRooms: Math.max(0, Number(r.otherRooms ?? 0)),
  livingRooms: Math.max(0, Number(r.livingRooms ?? 0)),
  diningRooms: Math.max(0, Number(r.diningRooms ?? 0)),
  laundryRooms: Math.max(0, Number(r.laundryRooms ?? 0)),
  officeRooms: Math.max(0, Number(r.officeRooms ?? 0)),
});

function interpretPrice(cleanObj: any) {
  const taxRate = Number(cleanObj?.tax_rate ?? 0);
  const taxMultiplier = 1 + taxRate / 100;

  const amountTotal = Number(cleanObj?.amount_total ?? cleanObj?.amount ?? 0);
  const amountBase = Number(cleanObj?.amount ?? 0);
  const isDiscounted = Boolean(cleanObj?.is_discounted);
  const discountedBase = Number(cleanObj?.discounted_amount ?? 0);

  let preTax: number;
  let discounted: number;
  let original: number;
  let saved: number;

  if (isDiscounted && discountedBase > 0) {
    preTax = discountedBase;
    discounted = discountedBase * taxMultiplier;
    original = amountTotal || amountBase * taxMultiplier;
    saved = Math.max(0, original - discounted);
  } else if (amountBase > 0) {
    preTax = amountBase;
    discounted =
      amountTotal && amountTotal >= amountBase * taxMultiplier - 0.01
        ? amountTotal
        : amountBase * taxMultiplier;
    original = discounted;
    saved = 0;
  } else if (amountTotal > 0) {
    discounted = amountTotal;
    preTax = taxMultiplier > 1 ? amountTotal / taxMultiplier : amountTotal;
    original = amountTotal;
    saved = 0;
  } else {
    preTax = 0;
    discounted = 0;
    original = 0;
    saved = 0;
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;

  return {
    preTax: round2(preTax),
    preTaxOriginal: round2(
      isDiscounted && discountedBase > 0
        ? amountBase || amountTotal / (taxMultiplier || 1)
        : preTax,
    ),
    discounted: round2(discounted),
    original: round2(original),
    saved: round2(saved),
    currency: cleanObj?.currency_pay
      ? String(cleanObj.currency_pay)
      : cleanObj?.country?.currency
      ? String(cleanObj.country.currency)
      : undefined,
  };
}

const PULSE_SIZE = 18;
const PULSE_RING = 44;

const PulsingDot: React.FC<{ heading: number }> = ({ heading }) => {
  const pulse = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.timing(pulse, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulse]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1.15] });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 0.45, 0],
  });

  return (
    <View
      style={{
        width: PULSE_RING,
        height: PULSE_RING,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <RNAnimated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: PULSE_RING,
          height: PULSE_RING,
          borderRadius: PULSE_RING / 2,
          backgroundColor: '#E53935',
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      <View
        style={{
          width: PULSE_SIZE,
          height: PULSE_SIZE,
          borderRadius: PULSE_SIZE / 2,
          backgroundColor: '#E53935',
          borderWidth: 2.5,
          borderColor: '#FFFFFF',
          transform: [{ rotate: `${heading}deg` }],
        }}
      />
    </View>
  );
};

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();
  const systemScheme = useColorScheme();
  const effectiveTheme = preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';
  const mapUI: 'light' | 'dark' = isDark ? 'dark' : 'light';
  const { height: SCREEN_H } = useWindowDimensions();

  const cleanData = useSelector((s: RootState) => s.user.clean);
  const pending = useSelector((s: RootState) => s.user.pending);
  const existing = useSelector((s: RootState) => s.user.user);
  const unreadChatCount = useSelector((s: RootState) => s.user.messageCount ?? 0);
  const statesList = useSelector(
    (s: RootState) =>
      s.data.authenticated?.states ?? s.data.unAuthenticated?.states ?? [],
  );
  const authenticated = useSelector((s: RootState) => s.data.authenticated);
  const pendingRating = useSelector((s: RootState) => s.user.pendingRating);
  const pendingTipCleanAmount = useSelector(
    (s: RootState) => (s.user as any).pendingTipCleanAmount ?? 0,
  );
  const cleanersLocation = useSelector((s: RootState) => s.user.cleanersLocation);
  const serverTimeOffset = useSelector(
    (s: RootState) => s.user.serverTimeOffset ?? 0,
  );
  const amendRequestTime = useSelector(
    (s: RootState) => s.user.amendRequestTime as string | null,
  );

  const bootstrappedRef = useRef(false);
  const coldStartCheckedRef = useRef(false);

  /* ───────────────── State ───────────────── */

  const [picked, setPicked] = useState<PickedAddress | null>(null);
  const [cleanType, setCleanType] = useState<CleanType | undefined>(undefined);
  const [rooms, setRooms] = useState<CleanRooms>(INITIAL_ROOMS);
  const [extras, setExtras] = useState<CleanExtras>(INITIAL_EXTRAS);
  const [frequency, setFrequency] = useState<FrequencyValue>({ kind: 'one_time' });
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<TimeValue>(null);
  const [frequencyId, setFrequencyId] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [promo, setPromo] = useState<AppliedPromo | null>(null);

  const isApplyingPromoRef = useRef(false);
  const suppressNoActiveCleanBounceUntilRef = useRef(0);

  const [estimatedAmount, setEstimatedAmount] = useState(0);
  const [originalAmount, setOriginalAmount] = useState(0);
  const [savedAmount, setSavedAmount] = useState(0);
  const [estimateCurrency, setEstimateCurrency] = useState<string>('CAD');
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const estimateRequestId = useRef(0);
  const estimateDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sheetIndex, setSheetIndex] = useState(0);
  const [sheetKind, setSheetKind] = useState<'service' | 'schedule' | null>(null);
  const [contentHeight, setContentHeight] = useState(420);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [isSearching, setIsSearching] = useState(false);
  const [isMatched, setIsMatched] = useState(false);
  const [showAmendView, setShowAmendView] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SEARCH_TIMEOUT_S);
  const [searchDeadline, setSearchDeadline] = useState<number | null>(null);
  const [amendTimeLeft, setAmendTimeLeft] = useState(AMEND_TIMEOUT_S);
  const [amendDiff, setAmendDiff] = useState<AmendDiff | null>(null);
  const acceptAmendFiredRef = useRef(false);

  const bookingRef = useRef(false);
  const lastBookedAtRef = useRef(0);
  const [bookingInFlight, setBookingInFlight] = useState(false);
  const lastReSearchKeyRef = useRef<string | null>(null);

  const [expiredCleanId, setExpiredCleanId] = useState<string | number | null>(null);

  const [persistedSearchStartedAt, setPersistedSearchStartedAt] = useState<number | null>(null);
  const [persistedSearchCleanId, setPersistedSearchCleanId] = useState<string | null>(null);

  const noCleanerDismissedForCleanRef = useRef<Set<string>>(new Set());
  const noCleanerFiredForCleanRef = useRef<Set<string>>(new Set());

  const retryGraceUntilRef = useRef<number>(0);
  const [retryGraceTick, setRetryGraceTick] = useState(0);

  const [showTipModal, setShowTipModal] = useState(false);
  const [tipHandled, setTipHandled] = useState(false);
  const [fetchedTipAmount, setFetchedTipAmount] = useState(0);
  const [fetchedTipCurrency, setFetchedTipCurrency] = useState('CAD');

  const [completingLoading, setCompletingLoading] = useState(false);
  const [reportingLoading, setReportingLoading] = useState(false);
  const [cancellingLoading, setCancellingLoading] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [retryLoading, setRetryLoading] = useState(false);
  const [contactMeLoading, setContactMeLoading] = useState(false);

  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [noCleanerVisible, setNoCleanerVisible] = useState(false);
  const [dismissingNoCleaner, setDismissingNoCleaner] = useState(false);

  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [etaMin, setEtaMin] = useState<number | null>(null);
  const [etaSec, setEtaSec] = useState<number | null>(null);
  const lastOriginRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const [directionsOrigin, setDirectionsOrigin] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  /* ───────────────── Derived values ───────────────── */

  const cleanTypes = useMemo<CleanType[]>(
    () => authenticated?.clean_types ?? [],
    [authenticated?.clean_types],
  );

  const cleanId: string | number | null = cleanData?.id ?? null;
  const cleanStatus = Number(cleanData?.status ?? 0);
  const cleanerStatus = Number(cleanData?.clean_cleaners_status ?? 0);
  const activeCleaner = useMemo(() => getActiveCleaner(cleanData), [cleanData]);

  const cleanerOrigin = useMemo(
    () =>
      selectCleanerOrigin({
        cleanersLocation,
        activeCleaner,
        nowMs: Date.now(),
        serverOffsetMs: serverTimeOffset,
      }),
    [cleanersLocation, activeCleaner, serverTimeOffset],
  );

  /* ───────────────── Cleaner-was-assigned latch ───────────────── */

  const cleanerWasAssignedRef = useRef<Set<string>>(new Set());
  const cleanerAssignedBootstrappedRef = useRef(false);
  const droppedOutHandledRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (cleanerAssignedBootstrappedRef.current) return;
    cleanerAssignedBootstrappedRef.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLEANER_ASSIGNED_STORAGE_KEY);
        if (raw) {
          const ids: string[] = JSON.parse(raw);
          ids.forEach((id) => cleanerWasAssignedRef.current.add(String(id)));
        }
      } catch {}
    })();
  }, []);

  const persistAssignedIds = useCallback(() => {
    AsyncStorage.setItem(
      CLEANER_ASSIGNED_STORAGE_KEY,
      JSON.stringify([...cleanerWasAssignedRef.current]),
    ).catch(() => {});
  }, []);

  useEffect(() => {
    if (cleanId == null) return;
    const key = String(cleanId);
    if (cleanerWasAssignedRef.current.has(key)) return;

    const assignedNow =
      Number(cleanerStatus) >= 1 ||
      (cleanData?.clean_cleaners ?? []).some((c: any) => {
        const st = c?.status_time ?? {};
        return (
          st.t1 != null ||
          st.t2 != null ||
          st.t3 != null ||
          st.t4 != null ||
          [1, 2, 3, 4, 5, 6, 9].includes(Number(c?.status))
        );
      });

    if (assignedNow) {
      cleanerWasAssignedRef.current.add(key);
      persistAssignedIds();
    }
  }, [cleanId, cleanerStatus, cleanData, persistAssignedIds]);

  const cleanerEverAssignedForClean = useCallback(
    (id: string | number | null | undefined): boolean => {
      if (id == null) return false;
      if (cleanerWasAssignedRef.current.has(String(id))) return true;
      return (cleanData?.clean_cleaners ?? []).some((c: any) => {
        const st = c?.status_time ?? {};
        return (
          st.t1 != null ||
          st.t2 != null ||
          st.t3 != null ||
          st.t4 != null ||
          [1, 2, 3, 4, 5, 6, 9].includes(Number(c?.status))
        );
      });
    },
    [cleanData],
  );

  /* ───────────────── User-initiated search invariant ───────────────── */

  const userInitiatedSearchRef = useRef(false);

  const cleanDestination = useMemo(() => {
    if (picked?.lat != null && picked?.lng != null) {
      return { latitude: picked.lat, longitude: picked.lng };
    }
    const pos = cleanData?.position;
    if (pos?.lat != null && pos?.lng != null) {
      return { latitude: Number(pos.lat), longitude: Number(pos.lng) };
    }
    return null;
  }, [picked?.lat, picked?.lng, cleanData?.position?.lat, cleanData?.position?.lng]);

  const cleanAmend = cleanData?.clean_amend;
  const cleanAmendOldest = cleanData?.clean_amend_oldest;
  const amend =
    cleanAmend?.status === 1
      ? cleanAmend
      : cleanAmendOldest?.status === 1
      ? cleanAmendOldest
      : cleanAmend;
  const hasPendingAmend = cleanAmend?.id != null && Number(cleanAmend.status) === 0;

  const cleanerDroppedOutRaw =
    cleanId != null &&
    Number(cleanStatus) === 1 &&
    Number(cleanerStatus) < 1 &&
    (cleanData?.clean_cleaners?.length ?? 0) === 0 &&
    cleanerEverAssignedForClean(cleanId);

  const cleanerDroppedOut =
    cleanerDroppedOutRaw &&
    cleanId != null &&
    !droppedOutHandledRef.current.has(String(cleanId));

  /* ───────────────── Bootstrap: getClean ───────────────── */

  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    console.log('[HOME] mount: dispatching getClean()');
    dispatch(getClean())
      .unwrap()
      .then((res) => {
        console.log('[HOME] mount: getClean resolved', {
          hasClean: !!res?.clean,
          cleanStatus: res?.clean?.status,
          cleanerStatus: res?.clean?.clean_cleaners_status,
        });
      })
      .catch((e) => {
        console.warn('[HOME] mount: getClean failed', e);
      });
  }, [dispatch]);

  /* ───────────────── Cold-start / resume reconciliation ───────────────── */
  //
  // Kills the "stuck on cleaning in progress after cold start" bug.
  //
  // When the app is killed mid-clean and reopened, Redux still holds the
  // OLD cleanData with a live clean_cleaners_status (1/3/4). The sheet
  // renders "cleaning in progress" from that snapshot. The mount
  // getClean() above WILL refresh it, but if getClean() is slow or fails,
  // the sheet stays stuck. This effect closes that gap by force-clearing
  // the local match flags whenever the clean is provably over.
  //
  // Three triggers:
  //   1. cleanData is null but isMatched/isSearching is true.
  //   2. cleanData.status is terminal (5/6/7/9/10/12).
  //   3. cleanData was created more than 6 hours ago (max clean duration).
  //
  // In all three cases we clear the sheet-local flags so the user sees the
  // booking form (or the tip sheet once pendingRating arrives).
  useEffect(() => {
    if (!cleanData && !isMatched && !isSearching && !showAmendView) return;

    const now = Date.now();

    // Case 1 — no clean at all, but the sheet still thinks it is active.
    if (cleanData == null) {
      if (isMatched || isSearching || showAmendView) {
        console.log(
          '[HOME][cold-start] cleanData is null — clearing stale sheet',
          {
            wasMatched: isMatched,
            wasSearching: isSearching,
            wasAmend: showAmendView,
          },
        );
        userInitiatedSearchRef.current = false;
        setIsMatched(false);
        setIsSearching(false);
        setShowAmendView(false);
        setSearchDeadline(null);
        setTimeLeft(SEARCH_TIMEOUT_S);
      }
      return;
    }

    const status = Number(cleanData.status ?? 0);
    const cStatus = Number(cleanData.clean_cleaners_status ?? 0);

    // Case 2 — clean is terminal. Whatever the sheet shows as active is stale.
    if (ENDED_STATUSES.includes(status)) {
      if (isMatched || isSearching || showAmendView) {
        console.log(
          '[HOME][cold-start] terminal clean — clearing stale sheet',
          {
            status,
            cStatus,
            wasMatched: isMatched,
            wasSearching: isSearching,
          },
        );
        userInitiatedSearchRef.current = false;
        setIsMatched(false);
        setIsSearching(false);
        setShowAmendView(false);
        setSearchDeadline(null);
        setTimeLeft(SEARCH_TIMEOUT_S);
      }
      return;
    }

    // Case 3 — clean is older than the max possible clean duration.
    const createdAtRaw =
      cleanData.created_at ??
      cleanData.search_started_at ??
      cleanData.updated_at ??
      null;

    if (!createdAtRaw) return;

    const createdAt = new Date(createdAtRaw).getTime();
    if (!Number.isFinite(createdAt)) return;

    const ageMs = now - createdAt;
    if (ageMs <= MAX_CLEAN_AGE_MS) return;

    if (coldStartCheckedRef.current) return;
    coldStartCheckedRef.current = true;

    if (isMatched || isSearching || showAmendView) {
      console.log(
        '[HOME][cold-start] clean older than 6h — clearing stale sheet',
        {
          cleanId: cleanData.id,
          status,
          cStatus,
          ageHours: (ageMs / 3_600_000).toFixed(2),
        },
      );
      userInitiatedSearchRef.current = false;
      setIsMatched(false);
      setIsSearching(false);
      setShowAmendView(false);
      setSearchDeadline(null);
      setTimeLeft(SEARCH_TIMEOUT_S);
    }

    console.log('[HOME][cold-start] dispatching getClean() to reconcile');
    dispatch(getClean());
  }, [cleanData, isMatched, isSearching, showAmendView, dispatch]);

  /* ───────────────── Persisted booking form ───────────────── */

  const formRestoredRef = useRef(false);

  useEffect(() => {
    if (formRestoredRef.current) return;
    formRestoredRef.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(BOOKING_FORM_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved?.picked) setPicked(saved.picked);
        if (saved?.cleanType) setCleanType(saved.cleanType);
        if (saved?.rooms) setRooms(clampRooms(saved.rooms));
        if (saved?.extras) setExtras(saved.extras);
        if (saved?.frequency) setFrequency(saved.frequency);
        if (saved?.date) setDate(new Date(saved.date));
        if (saved?.time) setTime(saved.time);
        if (saved?.frequencyId) setFrequencyId(saved.frequencyId);
        if (saved?.notes) setNotes(saved.notes);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        AsyncStorage.setItem(
          BOOKING_FORM_KEY,
          JSON.stringify({
            picked,
            cleanType,
            rooms,
            extras,
            frequency,
            date,
            time,
            frequencyId,
            notes,
          }),
        ).catch(() => {});
      }
    });
    return () => {
      sub.remove();
    };
  }, [picked, cleanType, rooms, extras, frequency, date, time, frequencyId, notes]);

  /* ───────────────── Persisted search state load ───────────────── */

  useEffect(() => {
    (async () => {
      try {
        const [rawStart, rawId, rawDismissed] = await Promise.all([
          AsyncStorage.getItem(SEARCH_STARTED_KEY),
          AsyncStorage.getItem(SEARCH_CLEANID_KEY),
          AsyncStorage.getItem(NOCLEANER_DISMISSED_KEY),
        ]);
        if (rawStart) {
          const n = Number(rawStart);
          if (Number.isFinite(n)) setPersistedSearchStartedAt(n);
        }
        if (rawId) setPersistedSearchCleanId(rawId);
        if (rawDismissed) {
          try {
            const arr: string[] = JSON.parse(rawDismissed);
            noCleanerDismissedForCleanRef.current = new Set(arr);
          } catch {}
        }
      } catch {}
    })();
  }, []);

  const persistNoCleanerDismissed = useCallback(() => {
    AsyncStorage.setItem(
      NOCLEANER_DISMISSED_KEY,
      JSON.stringify([...noCleanerDismissedForCleanRef.current]),
    ).catch(() => {});
  }, []);

  const markNoCleanerDismissed = useCallback(
    (id: string | number | null) => {
      if (id == null) return;
      noCleanerDismissedForCleanRef.current.add(String(id));
      persistNoCleanerDismissed();
    },
    [persistNoCleanerDismissed],
  );

  const clearNoCleanerDismissed = useCallback(
    (id: string | number | null) => {
      if (id == null) {
        noCleanerDismissedForCleanRef.current.clear();
      } else {
        noCleanerDismissedForCleanRef.current.delete(String(id));
      }
      persistNoCleanerDismissed();
    },
    [persistNoCleanerDismissed],
  );

  const persistSearchStart = useCallback((cleanIdForPersist: string | number | null) => {
    const now = Date.now();
    setPersistedSearchStartedAt(now);
    setPersistedSearchCleanId(
      cleanIdForPersist != null ? String(cleanIdForPersist) : null,
    );
    AsyncStorage.setItem(SEARCH_STARTED_KEY, String(now)).catch(() => {});
    if (cleanIdForPersist != null) {
      AsyncStorage.setItem(SEARCH_CLEANID_KEY, String(cleanIdForPersist)).catch(() => {});
    }
  }, []);

  const clearPersistedSearchStart = useCallback(() => {
    setPersistedSearchStartedAt(null);
    setPersistedSearchCleanId(null);
    AsyncStorage.removeItem(SEARCH_STARTED_KEY).catch(() => {});
    AsyncStorage.removeItem(SEARCH_CLEANID_KEY).catch(() => {});
  }, []);

  /* ───────────────── Expired clean id sync ───────────────── */

  useEffect(() => {
    if (cleanId == null) {
      setExpiredCleanId(null);
      return;
    }
    if (expiredCleanId != null && String(expiredCleanId) !== String(cleanId)) {
      setExpiredCleanId(null);
    }
  }, [cleanId]);

  /* ───────────────── prevCleanId latch reset ───────────────── */

  const prevCleanIdForLatchRef = useRef<string | number | null>(null);
  useEffect(() => {
    const prev = prevCleanIdForLatchRef.current;
    const curr = cleanId;
    if (prev != null && curr != null && String(prev) !== String(curr)) {
      noCleanerFiredForCleanRef.current.delete(String(curr));
    }
    prevCleanIdForLatchRef.current = curr;
  }, [cleanId]);

  const openNoCleaner = useCallback(
    (forCleanId?: string | number | null) => {
      if (dismissingNoCleaner) return;
      const key = forCleanId ?? cleanId;
      if (key == null) return;
      const keyStr = String(key);
      if (noCleanerFiredForCleanRef.current.has(keyStr)) return;
      if (noCleanerDismissedForCleanRef.current.has(keyStr)) return;
      noCleanerFiredForCleanRef.current.add(keyStr);
      setExpiredCleanId(key);
      setLoadingLabel(null);
      setNoCleanerVisible(true);
    },
    [dismissingNoCleaner, cleanId],
  );

  const closeNoCleaner = useCallback(() => {
    setDismissingNoCleaner(true);
    setNoCleanerVisible(false);
    setTimeout(() => setDismissingNoCleaner(false), 300);
  }, []);

  /* ───────────────── Snap points & sheet ───────────────── */

  const addressValue = picked?.label;
  const serviceValue = cleanType?.name;
  const currentStep = useMemo(() => {
    if (!addressValue) return 1;
    if (!serviceValue) return 2;
    if (!frequency.kind) return 3;
    if (frequency.kind !== 'one_time' && (!date || !time)) return 3;
    return 4;
  }, [addressValue, serviceValue, frequency.kind, date, time]);

  const isOneTime = frequency.kind === 'one_time';
  const estimate = estimatedAmount;

  const lastTypeRef = useRef<number | null>(null);
  useEffect(() => {
    const id = cleanType?.id ?? null;
    if (id == null) {
      lastTypeRef.current = null;
      return;
    }
    if (lastTypeRef.current === id) return;
    lastTypeRef.current = id;
    const preset = TYPE_PRESETS[id];
    if (preset) {
      setRooms(clampRooms(preset.rooms));
      setExtras(preset.extras);
    }
  }, [cleanType?.id]);

  const onContentLayout = useCallback(
    (e: { nativeEvent: { layout: { height: number } } }) => {
      const h = e.nativeEvent.layout.height;
      if (h > 0 && Math.abs(h - contentHeight) > 4) setContentHeight(h);
    },
    [contentHeight],
  );

  const snapPoints = useMemo(() => {
    const maxPx = (MAX_SNAP_PCT / 100) * SCREEN_H;
    const minPx = (MIN_SNAP_PCT / 100) * SCREEN_H;
    let buffer = BASE_EXTRA_BUFFER;
    if (promo && !isSearching && !isMatched && !showAmendView)
      buffer += PROMO_EXTRA_BUFFER;
    if (isSearching || isMatched || showAmendView) buffer = SEARCH_EXTRA_BUFFER;
    const needed = contentHeight + 4 + 24 + buffer;
    let fitPx = Math.min(needed, maxPx);
    if (isSearching || isMatched || showAmendView)
      fitPx = Math.min(fitPx, SCREEN_H * 0.85);
    fitPx = Math.max(minPx, fitPx);
    const pct = (px: number) => `${Math.round((px / SCREEN_H) * 100)}%` as const;
    return Array.from(new Set([pct(minPx), pct(fitPx), pct(maxPx)]));
  }, [contentHeight, SCREEN_H, promo, isSearching, isMatched, showAmendView]);

  const FIT_INDEX = Math.floor(snapPoints.length / 2);
  const sheetRef = useRef<BottomSheetHandle>(null);

  const lastSnapKeyRef = useRef('');
  const snapKey = `${snapPoints.join('|')}-${promo ? 'promo' : 'nopromo'}-${
    isSearching ? 'search' : isMatched ? 'match' : showAmendView ? 'amend' : 'idle'
  }`;
  useEffect(() => {
    if (lastSnapKeyRef.current === snapKey) return;
    const isFirst = lastSnapKeyRef.current === '';
    lastSnapKeyRef.current = snapKey;
    if (isFirst) return;
    const id = setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 100);
    return () => clearTimeout(id);
  }, [snapKey, FIT_INDEX]);

  const wasInSheetViewRef = useRef(false);
  useEffect(() => {
    const inSheetView = isSearching || isMatched || showAmendView;
    if (wasInSheetViewRef.current && !inSheetView) {
      wasInSheetViewRef.current = false;
      const id = setTimeout(() => sheetRef.current?.snapToIndex(0), 120);
      return () => clearTimeout(id);
    }
    wasInSheetViewRef.current = inSheetView;
  }, [isSearching, isMatched, showAmendView]);

  const hasPickedRef = useRef(false);
  useEffect(() => {
    if (picked && !hasPickedRef.current) {
      hasPickedRef.current = true;
      const id = setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 150);
      return () => clearTimeout(id);
    }
    if (!picked) hasPickedRef.current = false;
  }, [picked, FIT_INDEX]);

  const onSheetScroll = useCallback((e: any) => {
    sheetRef.current?.setScrollAtTop(e.nativeEvent.contentOffset.y <= 2);
  }, []);

  /* ───────────────── Map & location ───────────────── */

  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
    heading: number;
  } | null>(null);

  const dotRegion = useRef(
    new AnimatedRegion({
      latitude: 0,
      longitude: 0,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;

  const lastCameraMoveRef = useRef(0);
  const mapReadyRef = useRef(false);

  const [followMe, setFollowMe] = useState(true);
  const [rotateWithHeading, setRotateWithHeading] = useState(true);

  const followMeRef = useRef(followMe);
  const rotateRef = useRef(rotateWithHeading);
  const [followMode, setFollowMode] = useState<'off' | 'follow' | 'followWithHeading'>(
    'follow',
  );
  const followModeRef = useRef(followMode);

  const isMatchedRef = useRef(isMatched);
  const cleanerStatusRef = useRef(cleanerStatus);
  useEffect(() => {
    isMatchedRef.current = isMatched;
  }, [isMatched]);
  useEffect(() => {
    cleanerStatusRef.current = cleanerStatus;
  }, [cleanerStatus]);

  useEffect(() => {
    followModeRef.current = followMode;
  }, [followMode]);
  useEffect(() => {
    followMeRef.current = followMe;
  }, [followMe]);
  useEffect(() => {
    rotateRef.current = rotateWithHeading;
  }, [rotateWithHeading]);
  useEffect(() => {
    mapReadyRef.current = mapReady;
  }, [mapReady]);

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);

  const animateTo = useCallback((lat: number, lng: number, delta = 0.012) => {
    const run = () => {
      mapRef.current?.animateToRegion(
        {
          latitude: lat,
          longitude: lng,
          latitudeDelta: delta,
          longitudeDelta: delta,
        },
        500,
      );
    };
    if (mapReadyRef.current) run();
    else {
      const id = setTimeout(run, 400);
      return () => clearTimeout(id);
    }
  }, []);

  useEffect(() => {
    if (!picked) return;
    animateTo(picked.lat, picked.lng, 0.006);
  }, [picked?.lat, picked?.lng, animateTo]);

  const startWatching = useCallback(async () => {
    try {
      const first = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('location timeout')),
            LOCATION_FIX_TIMEOUT_MS,
          ),
        ),
      ]);

      const lat = first.coords.latitude;
      const lng = first.coords.longitude;
      setCurrentLocation({
        latitude: lat,
        longitude: lng,
        heading: first.coords.heading ?? 0,
      });
      dotRegion.setValue({
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0,
        longitudeDelta: 0,
      });

      const trackingActive =
        isMatchedRef.current &&
        (cleanerStatusRef.current === 1 || cleanerStatusRef.current === 2);
      if (!trackingActive) {
        animateTo(lat, lng, 0.012);
      }

      locationSubRef.current?.remove();
      locationSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5,
          timeInterval: 2000,
        },
        (loc) => {
          const { latitude, longitude, heading, speed } = loc.coords;
          dotRegion
            .timing({
              latitude,
              longitude,
              latitudeDelta: 0,
              longitudeDelta: 0,
              duration: 500,
              useNativeDriver: false,
            } as any)
            .start();

          setCurrentLocation({ latitude, longitude, heading: heading ?? 0 });

          const trackingActive2 =
            isMatchedRef.current &&
            (cleanerStatusRef.current === 1 || cleanerStatusRef.current === 2);

          const shouldFollow = followMeRef.current && !trackingActive2;
          const shouldRotate = rotateRef.current && !trackingActive2;

          if (shouldFollow || shouldRotate) {
            const now = Date.now();
            if (now - lastCameraMoveRef.current > 1000) {
              lastCameraMoveRef.current = now;
              const headingValid =
                shouldRotate &&
                Number.isFinite(heading) &&
                heading >= 0 &&
                (speed ?? 0) > 0.5;
              mapRef.current?.animateCamera(
                {
                  ...(shouldFollow ? { center: { latitude, longitude } } : {}),
                  heading: headingValid ? heading : 0,
                  pitch: 0,
                  zoom: 16,
                },
                { duration: 800 },
              );
            }
          }
        },
      );
    } catch (err: any) {
      Alert.alert(
        t('home.location_fetch_failed_title', {
          defaultValue: 'Could not get your location',
        }),
        t('home.location_fetch_failed_body', {
          defaultValue: 'Make sure location services are on and try again.',
        }),
      );
    }
  }, [animateTo, dotRegion, t]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const existingPerm = await Location.getForegroundPermissionsAsync();
      if (existingPerm.status === 'granted') {
        if (cancelled) return;
        await startWatching();
        return;
      }
      Alert.alert(
        t('home.location_permission_title', { defaultValue: 'Enable location' }),
        t('home.location_permission_body', {
          defaultValue:
            'SwipeKlin uses your location to show cleaners near you and to track your cleaner’s arrival. Your location is only used while the app is open.',
        }),
        [
          { text: t('common.not_now', { defaultValue: 'Not now' }), style: 'cancel' },
          {
            text: t('common.continue', { defaultValue: 'Continue' }),
            onPress: async () => {
              const { status } = await Location.requestForegroundPermissionsAsync();
              if (cancelled) return;
              if (status === 'granted') {
                await startWatching();
              } else {
                Alert.alert(
                  t('home.location_permission_denied_title', {
                    defaultValue: 'Location disabled',
                  }),
                  t('home.location_permission_denied_body', {
                    defaultValue:
                      'You can enable location in Settings to see cleaners near you.',
                  }),
                  [
                    {
                      text: t('common.cancel', { defaultValue: 'Cancel' }),
                      style: 'cancel',
                    },
                    {
                      text: t('common.open_settings', {
                        defaultValue: 'Open Settings',
                      }),
                      onPress: () => Linking.openSettings().catch(() => {}),
                    },
                  ],
                );
              }
            },
          },
        ],
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      locationSubRef.current?.remove();
      locationSubRef.current = null;
    };
  }, []);

  const promoCodeRef = useRef<string | null>(null);

  const RECURRING_DAYS: Record<string, number> = {
    weekly: 7,
    biweekly: 14,
    monthly: 30,
    quarterly: 84,
    semiannual: 182,
    annual: 365,
  };

  const buildPayload = useCallback(() => {
    if (!picked || !cleanType) return null;
    let state_id = picked.state_id ?? null;
    if (!state_id && statesList.length) {
      const normalized = (picked as any)?.state?.trim?.().toLowerCase?.();
      const found = normalized
        ? statesList.find(
            (s: any) => String(s.name ?? '').toLowerCase() === normalized,
          )
        : undefined;
      state_id = found?.id ?? null;
    }
    const isScheduled = frequency.kind === 'recurring' || frequency.kind === 'custom';
    const hhmm = to24hTimeString(time);
    const scheduleDate =
      isScheduled && date
        ? combineDateAndTime(formatDateOnly(date), hhmm).toISOString()
        : '';

    return {
      location: picked.label,
      position: { lat: picked.lat, lng: picked.lng },
      state_id,
      clean_type_id: cleanType.id,
      cleaners: 1,
      bedrooms: Math.max(1, rooms.bedrooms),
      washrooms: Math.max(1, rooms.washrooms),
      kitchens: Math.max(0, rooms.kitchens),
      otherrooms: Math.max(0, rooms.otherRooms),
      livingrooms: Math.max(0, rooms.livingRooms),
      dinningrooms: Math.max(0, rooms.diningRooms),
      laundryrooms: Math.max(0, rooms.laundryRooms),
      officerooms: Math.max(0, rooms.officeRooms),
      extras: {
        refridgerator: extras.refrigerators,
        stove: extras.stoves,
        dish_washer: extras.dishWasher,
        microwave: extras.microwave,
      },
      notes,
      amount: 0,
      type: frequency.kind === 'recurring' ? 1 : frequency.kind === 'custom' ? 2 : 0,
      frequency:
        frequency.kind === 'recurring'
          ? RECURRING_DAYS[frequency.interval ?? 'weekly'] ?? 0
          : 0,
      occurrence: frequency.kind === 'recurring' ? 1 : 0,
      schedule_date: scheduleDate,
      referral_code: promo?.code ?? null,
    };
  }, [
    picked,
    cleanType,
    statesList,
    rooms,
    extras,
    notes,
    frequency.kind,
    frequency.interval,
    frequencyId,
    date,
    time,
    promo?.code,
  ]);

  /* ───────────────── Estimate effect #1 ───────────────── */

  useEffect(() => {
    if (isApplyingPromoRef.current) {
      isApplyingPromoRef.current = false;
      return;
    }

    if (!picked || !cleanType) {
      setEstimatedAmount(0);
      setOriginalAmount(0);
      setSavedAmount(0);
      setEstimateError(null);
      setEstimateLoading(false);
      return;
    }
    const payload = buildPayload();
    if (!payload) return;
    if (estimateDebounceRef.current) clearTimeout(estimateDebounceRef.current);
    const requestId = ++estimateRequestId.current;
    setEstimateLoading(true);
    setEstimateError(null);

    estimateDebounceRef.current = setTimeout(async () => {
      try {
        const res = await Client<any>({
          method: 'POST',
          path: CALCULATE_PRICE,
          data: payload,
          processError: false,
        });
        if (requestId !== estimateRequestId.current) return;
        const cleanObj = unwrapClean(res?.data);
        const price = interpretPrice(cleanObj);
        setEstimatedAmount(price.preTax);
        setOriginalAmount(price.preTaxOriginal);
        setSavedAmount(price.saved);
        if (price.currency) setEstimateCurrency(price.currency);
      } catch (err: any) {
        if (requestId !== estimateRequestId.current) return;
        setEstimateError(
          String(
            err?.response?.data?.message ??
              err?.message ??
              t('home.estimate.error', { defaultValue: 'Could not get price' }),
          ),
        );
      } finally {
        if (requestId === estimateRequestId.current) setEstimateLoading(false);
      }
    }, ESTIMATE_DEBOUNCE_MS);

    return () => {
      if (estimateDebounceRef.current) clearTimeout(estimateDebounceRef.current);
    };
  }, [buildPayload, picked, cleanType, t, promo?.code]);

  /* ───────────────── MAIN MATCH STATE MACHINE ───────────────── */

  useEffect(() => {
    if (!cleanData) return;
    if (bookingInFlight || retryLoading) return;
    if (noCleanerVisible) return;
    if (cancellingLoading || completingLoading || reportingLoading) return;

    const ended = ENDED_STATUSES.includes(Number(cleanStatus));

    if (isMatched && Number(cleanerStatus) < 1) {
      const recoveryKey = `${cleanId ?? 'x'}:${cleanerStatus}:${cleanStatus}`;
      if (lastReSearchKeyRef.current === recoveryKey) return;
      lastReSearchKeyRef.current = recoveryKey;

      setIsMatched(false);
      setIsSearching(false);
      setShowAmendView(false);
      setTimeLeft(SEARCH_TIMEOUT_S);
      setSearchDeadline(null);
      setExpiredCleanId(null);
      return;
    }

    if (ended) return;

    if (cleanId != null && droppedOutHandledRef.current.has(String(cleanId))) {
      return;
    }

    if (cleanerDroppedOut) {
      return;
    }

    if (hasPendingAmend) {
      if (!showAmendView) setShowAmendView(true);
      return;
    }

    if (cleanId != null && Number(cleanerStatus) < 1 && !isSearching) {
      setIsSearching(true);
      setIsMatched(false);
      setShowAmendView(false);
      if (searchDeadline == null) {
        const startedRaw =
          cleanData?.search_started_at ??
          cleanData?.created_at ??
          cleanData?.updated_at ??
          null;
        const startedAt = startedRaw ? new Date(startedRaw).getTime() : NaN;
        setSearchDeadline(
          Number.isFinite(startedAt)
            ? startedAt + SEARCH_TIMEOUT_S * 1000
            : Date.now() + SEARCH_TIMEOUT_S * 1000,
        );
      }
      return;
    }

    if (Number(cleanerStatus) >= 1) {
      if (!isMatched) {
        setIsMatched(true);
        setIsSearching(false);
        setShowAmendView(false);
        lastReSearchKeyRef.current = null;
        setExpiredCleanId(null);
        clearPersistedSearchStart();
        clearNoCleanerDismissed(cleanId);
      }
      return;
    }
  }, [
    cleanData,
    cleanStatus,
    cleanerStatus,
    hasPendingAmend,
    showAmendView,
    isMatched,
    isSearching,
    bookingInFlight,
    retryLoading,
    noCleanerVisible,
    cancellingLoading,
    completingLoading,
    reportingLoading,
    expiredCleanId,
    cleanId,
    searchDeadline,
    cleanerDroppedOut,
    clearPersistedSearchStart,
    clearNoCleanerDismissed,
  ]);

  /* ───────────────── Deadline recovery ───────────────── */

  useEffect(() => {
    if (!cleanData) return;
    if (searchDeadline != null) return;
    if (retryLoading) return;
    if (inRetryGrace()) return;
    if (expiredCleanId != null && String(expiredCleanId) === String(cleanId)) return;
    if (Number(cleanerStatus) >= 1) return;
    if (ENDED_STATUSES.includes(Number(cleanStatus))) return;
    if (cleanerDroppedOut) return;
    if (cleanId != null && droppedOutHandledRef.current.has(String(cleanId))) return;
    if (!userInitiatedSearchRef.current) return;

    const startedAtRaw =
      cleanData?.search_started_at ??
      cleanData?.created_at ??
      cleanData?.updated_at ??
      null;
    if (!startedAtRaw) return;
    const startedAt = new Date(startedAtRaw).getTime();
    if (!Number.isFinite(startedAt)) return;
    setSearchDeadline(startedAt + SEARCH_TIMEOUT_S * 1000);
  }, [
    cleanData,
    cleanerStatus,
    cleanStatus,
    searchDeadline,
    expiredCleanId,
    cleanId,
    retryLoading,
    retryGraceTick,
    inRetryGrace,
    cleanerDroppedOut,
  ]);

  /* ───────────────── Amend diff compute ───────────────── */

  useEffect(() => {
    if (!hasPendingAmend) {
      if (showAmendView) {
        setShowAmendView(false);
        setAmendDiff(null);
      }
      return;
    }
    setShowAmendView(true);
    setAmendTimeLeft(AMEND_TIMEOUT_S);
    acceptAmendFiredRef.current = false;

    const changedRooms = new Set<keyof CleanRooms>();
    const roomOldValues: Partial<Record<keyof CleanRooms, number>> = {};
    (Object.keys(ROOM_API_MAP) as (keyof CleanRooms)[]).forEach((k) => {
      const apiKey = ROOM_API_MAP[k];
      const oldV = Number(cleanData?.[apiKey] ?? 0);
      const newV = Number(cleanAmend?.[apiKey] ?? 0);
      if (oldV !== newV) {
        changedRooms.add(k);
        roomOldValues[k] = oldV;
      }
    });
    const changedExtras = new Set<keyof CleanExtras>();
    const extraOldValues: Partial<Record<keyof CleanExtras, number>> = {};
    (Object.keys(EXTRA_API_MAP) as (keyof CleanExtras)[]).forEach((k) => {
      const apiKey = EXTRA_API_MAP[k];
      const oldV = Number(cleanData?.extras?.[apiKey] ?? 0);
      const newV = Number(cleanAmend?.extras?.[apiKey] ?? 0);
      if (oldV !== newV) {
        changedExtras.add(k);
        extraOldValues[k] = oldV;
      }
    });
    setAmendDiff({
      serviceChanged: cleanAmend?.clean_type_id !== cleanData?.clean_type_id,
      roomKeys: changedRooms,
      extraKeys: changedExtras,
      roomOldValues,
      extraOldValues,
      priceOldValue: Number(cleanData?.amount_total ?? cleanData?.amount ?? 0),
    });
  }, [hasPendingAmend, cleanAmend?.id, cleanAmend?.status, cleanData, showAmendView]);

  /* ───────────────── Amend countdown ───────────────── */

  useEffect(() => {
    if (!showAmendView || !hasPendingAmend || !amendRequestTime) return;
    const tick = () => {
      const now = Date.now() + (serverTimeOffset || 0);
      const start = new Date(amendRequestTime).getTime();
      const left = Math.max(0, AMEND_TIMEOUT_S * 1000 - (now - start));
      setAmendTimeLeft(Math.ceil(left / 1000));
      if (left <= 0 && !acceptAmendFiredRef.current) {
        acceptAmendFiredRef.current = true;
        handleAcceptAmend();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      clearInterval(id);
    };
  }, [showAmendView, hasPendingAmend, amendRequestTime, serverTimeOffset]);

  /* ───────────────── Search countdown ───────────────── */

  useEffect(() => {
    if (!isSearching) return;
    if (!cleanId) return;
    if (searchDeadline == null) return;

    const expire = () => {
      userInitiatedSearchRef.current = false;

      if (retryLoading) {
        setSearchDeadline(null);
        return;
      }
      setSearchDeadline(null);
      setIsSearching(false);
      setIsMatched(false);
      setShowAmendView(false);
      setExpiredCleanId(null);
      setLoadingLabel(null);
      clearPersistedSearchStart();

      if (cleanId != null) {
        noCleanerFiredForCleanRef.current.delete(String(cleanId));
      }
      openNoCleaner(cleanId);
    };

    const computeLeft = () =>
      Math.max(0, Math.ceil((searchDeadline - Date.now()) / 1000));

    const initial = computeLeft();
    setTimeLeft(initial);
    if (initial <= 0) {
      expire();
      return;
    }

    const id = setInterval(() => {
      const left = computeLeft();
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(id);
        expire();
      }
    }, 1000);

    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (retryLoading) {
        setRetryLoading(false);
        setLoadingLabel(null);
      }
      if (contactMeLoading) {
        setContactMeLoading(false);
        setLoadingLabel(null);
      }
      const left = computeLeft();
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(id);
        setTimeout(expire, 0);
      }
    });

    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [
    isSearching,
    cleanId,
    searchDeadline,
    openNoCleaner,
    retryLoading,
    contactMeLoading,
    clearPersistedSearchStart,
  ]);

  /* ───────────────── No-cleaner watchdog ───────────────── */

  useEffect(() => {
    if (noCleanerVisible) return;
    if (dismissingNoCleaner) return;
    if (retryLoading || contactMeLoading) return;
    if (reportModalOpen || showTipModal || reportSubmitting) return;
    if (!cleanId) return;
    if (ENDED_STATUSES.includes(Number(cleanStatus))) return;
    if (Number(cleanerStatus) >= 1) return;
    if (cleanerDroppedOut) return;
    if (droppedOutHandledRef.current.has(String(cleanId))) return;

    if (noCleanerDismissedForCleanRef.current.has(String(cleanId))) return;
    if (noCleanerFiredForCleanRef.current.has(String(cleanId))) return;

    const startedAtRaw =
      cleanData?.search_started_at ??
      cleanData?.created_at ??
      cleanData?.updated_at ??
      null;
    const startedAt = startedAtRaw ? new Date(startedAtRaw).getTime() : NaN;

    const persistedMatchesCurrent =
      persistedSearchCleanId != null
        ? String(persistedSearchCleanId) === String(cleanId)
        : true;

    const persistedDeadline =
      persistedMatchesCurrent && persistedSearchStartedAt != null
        ? persistedSearchStartedAt + SEARCH_TIMEOUT_S * 1000
        : null;

    const derivedDeadline =
      searchDeadline ??
      (Number.isFinite(startedAt) ? startedAt + SEARCH_TIMEOUT_S * 1000 : null) ??
      persistedDeadline;

    if (derivedDeadline == null) return;
    if (Date.now() < derivedDeadline) return;

    setExpiredCleanId(null);
    setLoadingLabel(null);
    setIsSearching(false);
    setIsMatched(false);
    setSearchDeadline(null);
    clearPersistedSearchStart();
    openNoCleaner(cleanId);
  }, [
    noCleanerVisible,
    dismissingNoCleaner,
    retryLoading,
    contactMeLoading,
    reportModalOpen,
    showTipModal,
    reportSubmitting,
    cleanId,
    cleanStatus,
    cleanerStatus,
    cleanData?.search_started_at,
    cleanData?.created_at,
    cleanData?.updated_at,
    searchDeadline,
    persistedSearchStartedAt,
    persistedSearchCleanId,
    cleanerDroppedOut,
    openNoCleaner,
    clearPersistedSearchStart,
  ]);

  /* ───────────────── Origin drift ───────────────── */

  const originDriftThresholdM = (km: number | null): number => {
    if (!Number.isFinite(km as number)) return 75;
    const remainingM = (km as number) * 1000;
    if (remainingM <= 100) return 10;
    if (remainingM <= 1000) return 20;
    return 75;
  };

  useEffect(() => {
    const shouldTrack =
      isMatched &&
      !!cleanerOrigin &&
      !!cleanDestination &&
      (cleanerStatus === 1 || cleanerStatus === 2);

    if (!shouldTrack) {
      if (directionsOrigin !== null) setDirectionsOrigin(null);
      if (lastOriginRef.current !== null) lastOriginRef.current = null;
      if (distanceKm !== null) setDistanceKm(null);
      if (etaMin !== null) setEtaMin(null);
      if (etaSec !== null) setEtaSec(null);
      return;
    }

    const next = { latitude: cleanerOrigin!.lat, longitude: cleanerOrigin!.lng };
    const prev = lastOriginRef.current;

    if (!prev) {
      lastOriginRef.current = next;
      setDirectionsOrigin(next);
      return;
    }

    const R = 6371000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(next.latitude - prev.latitude);
    const dLng = toRad(next.longitude - prev.longitude);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(prev.latitude)) *
        Math.cos(toRad(next.latitude)) *
        Math.sin(dLng / 2) ** 2;
    const metres = R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

    if (metres >= originDriftThresholdM(distanceKm)) {
      lastOriginRef.current = next;
      setDirectionsOrigin(next);
    }
  }, [
    isMatched,
    cleanerStatus,
    cleanerOrigin?.lat,
    cleanerOrigin?.lng,
    cleanDestination?.latitude,
    cleanDestination?.longitude,
    distanceKm,
  ]);

  /* ───────────────── Fit to coordinates when matched ───────────────── */

  const hasPannedForCleanRef = useRef<string | number | null>(null);

  useEffect(() => {
    if (!isMatched || !cleanerOrigin || !cleanDestination) return;
    if (!mapReady) return;

    const key = cleanId ?? 'unknown';
    if (hasPannedForCleanRef.current === key) return;
    hasPannedForCleanRef.current = key;

    const R = 6371000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(cleanDestination.latitude - cleanerOrigin.lat);
    const dLng = toRad(cleanDestination.longitude - cleanerOrigin.lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(cleanerOrigin.lat)) *
        Math.cos(toRad(cleanDestination.latitude)) *
        Math.sin(dLng / 2) ** 2;
    const metres = R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

    const id = setTimeout(() => {
      if (metres < 100) {
        const midLat = (cleanerOrigin.lat + cleanDestination.latitude) / 2;
        const midLng = (cleanerOrigin.lng + cleanDestination.longitude) / 2;
        mapRef.current?.animateToRegion(
          {
            latitude: midLat,
            longitude: midLng,
            latitudeDelta: MIN_TRACKING_DELTA,
            longitudeDelta: MIN_TRACKING_DELTA,
          },
          500,
        );
        return;
      }

      mapRef.current?.fitToCoordinates(
        [{ latitude: cleanerOrigin.lat, longitude: cleanerOrigin.lng }, cleanDestination],
        { edgePadding: { top: 140, right: 60, bottom: 420, left: 60 }, animated: true },
      );

      setTimeout(() => {
        mapRef.current
          ?.getCamera()
          .then((camera) => {
            if (!camera?.center?.latitude || camera?.center?.longitude == null) return;
            if (camera.zoom != null && camera.zoom > MAX_TRACKING_ZOOM) {
              const cappedDelta = Math.max(
                MIN_TRACKING_DELTA,
                360 / Math.pow(2, MAX_TRACKING_ZOOM),
              );
              mapRef.current?.animateToRegion(
                {
                  latitude: camera.center.latitude,
                  longitude: camera.center.longitude,
                  latitudeDelta: cappedDelta,
                  longitudeDelta: cappedDelta,
                },
                350,
              );
            }
          })
          .catch(() => {});
      }, 500);
    }, 400);

    return () => {
      clearTimeout(id);
    };
  }, [
    isMatched,
    cleanerOrigin?.lat,
    cleanerOrigin?.lng,
    cleanDestination?.latitude,
    cleanDestination?.longitude,
    cleanId,
    mapReady,
  ]);

  /* ───────────────── Re-fit on user movement ───────────────── */

  const lastLocationAtRef = useRef<number>(0);
  useEffect(() => {
    if (!currentLocation) return;
    const now = Date.now();
    if (now - lastLocationAtRef.current < 3000) return;
    lastLocationAtRef.current = now;

    const trackingActive =
      isMatched &&
      !!cleanerOrigin &&
      !!cleanDestination &&
      (cleanerStatus === 1 || cleanerStatus === 2);
    if (!trackingActive) return;

    const id = setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        [{ latitude: cleanerOrigin!.lat, longitude: cleanerOrigin!.lng }, cleanDestination!],
        { edgePadding: { top: 140, right: 60, bottom: 420, left: 60 }, animated: true },
      );
      setTimeout(() => {
        mapRef.current
          ?.getCamera()
          .then((camera) => {
            if (!camera?.center?.latitude || camera?.center?.longitude == null) return;
            if (camera.zoom != null && camera.zoom > MAX_TRACKING_ZOOM) {
              const cappedDelta = Math.max(
                MIN_TRACKING_DELTA,
                360 / Math.pow(2, MAX_TRACKING_ZOOM),
              );
              mapRef.current?.animateToRegion(
                {
                  latitude: camera.center.latitude,
                  longitude: camera.center.longitude,
                  latitudeDelta: cappedDelta,
                  longitudeDelta: cappedDelta,
                },
                350,
              );
            }
          })
          .catch(() => {});
      }, 500);
    }, 500);

    return () => {
      clearTimeout(id);
    };
  }, [currentLocation?.latitude, currentLocation?.longitude, isMatched, cleanerStatus]);

  /* ───────────────── Back handler ───────────────── */

  useEffect(() => {
    const onBack = () => {
      if (reportModalOpen) {
        if (!reportSubmitting) setReportModalOpen(false);
        return true;
      }
      if (addressModalOpen) {
        setAddressModalOpen(false);
        return true;
      }
      if (sheetKind) {
        setSheetKind(null);
        return true;
      }
      if (noCleanerVisible) {
        closeNoCleaner();
        return true;
      }
      if (showTipModal) {
        setShowTipModal(false);
        return true;
      }
      if (isSearching || isMatched || showAmendView) {
        handleCancelSearch();
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => {
      sub.remove();
    };
  }, [
    reportModalOpen,
    reportSubmitting,
    addressModalOpen,
    sheetKind,
    isSearching,
    isMatched,
    showAmendView,
    noCleanerVisible,
    showTipModal,
  ]);

  /* ───────────────── TERMINAL STATUS HANDLER ───────────────── */

  const handledCleanIdRef = useRef<string | number | null>(null);

  useEffect(() => {
    const ended = cleanData != null && ENDED_STATUSES.includes(Number(cleanStatus));

    if (!ended) {
      handledCleanIdRef.current = null;
      return;
    }
    if (handledCleanIdRef.current === cleanId) return;
    handledCleanIdRef.current = cleanId;

    userInitiatedSearchRef.current = false;
    setIsSearching(false);
    setIsMatched(false);
    setShowAmendView(false);
    setAmendDiff(null);
    setTimeLeft(SEARCH_TIMEOUT_S);
    setAmendTimeLeft(AMEND_TIMEOUT_S);
    setSearchDeadline(null);
    lastReSearchKeyRef.current = null;
    setExpiredCleanId(null);
    clearPersistedSearchStart();
    clearNoCleanerDismissed(cleanId);

    if (RATING_STATUSES.includes(Number(cleanStatus))) {
      dispatch(clearPendingRatings());
      dispatch(setPendingRatingFromNotification(cleanData.id));
    }

    dispatch(clearCleanRequest());

    const refreshId = setTimeout(() => {
      if (handledCleanIdRef.current === cleanId) {
        dispatch(getClean());
      }
    }, 1500);

    return () => {
      clearTimeout(refreshId);
    };
  }, [
    cleanData,
    cleanStatus,
    cleanerStatus,
    cleanId,
    dispatch,
    clearPersistedSearchStart,
    clearNoCleanerDismissed,
  ]);

  /* ───────────────── Pending rating / tip fetch (HARDENED) ───────────────── */
  //
  // The tip flow is the anchor for "notification tapped → tip sheet shows".
  // Three guarantees this effect provides:
  //
  //  1. Every non-null pendingRating resets tipHandled → the TipModal can
  //     show again on subsequent notification taps for the same clean.
  //  2. When pendingRating is set, we force-clear isMatched / isSearching
  //     / showAmendView so the HomeSheet renders the booking form under
  //     the TipModal. Without this, a cold-start stale "in progress"
  //     sheet stays visible behind the modal.
  //  3. The history fetch still drives the actual amount / currency, so
  //     the TipModal shows the correct numbers.
  useEffect(() => {
    if (!pendingRating) {
      setTipHandled(false);
      setShowTipModal(false);
      setFetchedTipAmount(0);
      setFetchedTipCurrency('CAD');
      return;
    }

    setTipHandled(false);
    setIsMatched(false);
    setIsSearching(false);
    setShowAmendView(false);
    setSearchDeadline(null);
    setNoCleanerVisible(false);
    setTimeLeft(SEARCH_TIMEOUT_S);

    const ratingCleanId = String(pendingRating);
    let cancelled = false;

    (async () => {
      try {
        const res = await Client<any>({
          method: 'GET',
          path: `history/${ratingCleanId}`,
          processError: false,
        });
        if (cancelled) return;

        const historyClean =
          res?.data?.history ?? res?.data?.clean ?? res?.data;
        const amount = Number(
          historyClean?.amount ??
            historyClean?.amount_total ??
            pendingTipCleanAmount ??
            0,
        );
        const currency =
          historyClean?.country?.currency ??
          historyClean?.currency_pay ??
          'CAD';

        setFetchedTipAmount(amount);
        setFetchedTipCurrency(String(currency));

        if (amount > 0) {
          setShowTipModal(true);
        } else {
          setTipHandled(true);
          navigation.navigate('Rating', {
            bookingId: ratingCleanId,
            status: 7,
          });
        }
      } catch {
        if (cancelled) return;

        if (pendingTipCleanAmount > 0) {
          setFetchedTipAmount(pendingTipCleanAmount);
          setShowTipModal(true);
        } else {
          setTipHandled(true);
          navigation.navigate('Rating', {
            bookingId: ratingCleanId,
            status: 7,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pendingRating, pendingTipCleanAmount, navigation]);

  /* ───────────────── Tip handlers ───────────────── */

  const handleTip = useCallback(
    async (percentage: number | null) => {
      setShowTipModal(false);
      setTipHandled(true);
      if (pendingRating)
        navigation.navigate('Rating', { bookingId: String(pendingRating), status: 7 });
      if (pendingRating && percentage !== null && percentage > 0) {
        dispatch(tipCleaner({ cleanId: pendingRating, tipPercentage: percentage }))
          .unwrap()
          .catch(() => {});
      }
    },
    [pendingRating, dispatch, navigation],
  );

  const handleSkipTip = useCallback(() => {
    setShowTipModal(false);
    setTipHandled(true);
    if (pendingRating)
      navigation.navigate('Rating', { bookingId: String(pendingRating), status: 7 });
  }, [pendingRating, navigation]);

  /* ───────────────── Reset / clear handlers ───────────────── */

  const resetBookingForm = useCallback(() => {
    const stalePromo = promo?.code;
    setPicked(null);
    setCleanType(undefined);
    setRooms(INITIAL_ROOMS);
    setExtras(INITIAL_EXTRAS);
    setFrequency({ kind: 'one_time' });
    setDate(null);
    setTime(null);
    setFrequencyId(undefined);
    setNotes('');
    setPromo(null);
    promoCodeRef.current = null;
    setEstimatedAmount(0);
    setOriginalAmount(0);
    setSavedAmount(0);
    setEstimateError(null);
    setEstimateLoading(false);
    lastTypeRef.current = null;
    clearPersistedSearchStart();
    AsyncStorage.removeItem(BOOKING_FORM_KEY).catch(() => {});

    if (stalePromo) {
      Client<any>({
        method: 'POST',
        path: REMOVE_REFERRAL,
        data: { referral_code: stalePromo },
        processError: false,
      }).catch(() => {});
    }
  }, [promo?.code, clearPersistedSearchStart]);

  const handleAddressConfirm = useCallback((a: PickedAddress) => {
    setPicked(a);
    setAddressModalOpen(false);
  }, []);

  const clearAddress = useCallback(() => {
    setPicked(null);
    setEstimatedAmount(0);
    setOriginalAmount(0);
    setSavedAmount(0);
    setEstimateError(null);
  }, []);

  const openService = useCallback(() => {
    setSheetKind('service');
  }, []);
  const clearService = useCallback(() => {
    setCleanType(undefined);
    setRooms(INITIAL_ROOMS);
    setExtras(INITIAL_EXTRAS);
    setEstimatedAmount(0);
    setOriginalAmount(0);
    setSavedAmount(0);
    setEstimateError(null);
    lastTypeRef.current = null;
  }, []);

  const openSchedule = useCallback(() => {
    setSheetKind('schedule');
  }, []);
  const clearFrequency = useCallback(() => {
    setFrequency({ kind: 'one_time' });
    setDate(null);
    setTime(null);
    setFrequencyId(undefined);
  }, []);

  const openMaps = useCallback(() => {
    if (!picked) return;
    const url = Platform.select({
      ios: `maps:0,0?q=${picked.lat},${picked.lng}`,
      android: `geo:0,0?q=${picked.lat},${picked.lng}`,
    });
    if (url) Linking.openURL(url);
  }, [picked]);

  const onOpenChat = useCallback(() => {
    dispatch(setMessageCount(0));
    navigation.navigate('ChatRoom', { bookingId: String(cleanId ?? '') });
  }, [dispatch, navigation, cleanId]);

  const onCancelClean = useCallback(() => {
    if (!cleanId || completingLoading || reportingLoading || cancellingLoading) return;
    Alert.alert(
      t('home.matched.cancel_confirm_title', { defaultValue: 'Cancel this clean?' }),
      t('home.matched.cancel_confirm_body', {
        defaultValue:
          'The cleaner will be notified and the clean will be cancelled. A cancellation fee may apply.',
      }),
      [
        {
          text: t('common.keep_cleaning', { defaultValue: 'Keep cleaning' }),
          style: 'cancel',
        },
        {
          text: t('home.matched.cancel_confirm_action', {
            defaultValue: 'Cancel clean',
          }),
          style: 'destructive',
          onPress: async () => {
            setCancellingLoading(true);
            setLoadingLabel(t('home.loading.cancelling', { defaultValue: 'Cancelling…' }));
            try {
              await dispatch(
                cancelClean({
                  payload: { id: String(cleanId), status: 5, review_rating: 0 },
                  navigation,
                }),
              ).unwrap();
              resetBookingForm();
              clearNoCleanerDismissed(cleanId);
            } catch {
            } finally {
              userInitiatedSearchRef.current = false;
              setCancellingLoading(false);
              setLoadingLabel(null);
            }
          },
        },
      ],
    );
  }, [
    cleanId,
    dispatch,
    navigation,
    t,
    completingLoading,
    reportingLoading,
    cancellingLoading,
    resetBookingForm,
    clearNoCleanerDismissed,
  ]);

  const onReportIssue = useCallback(() => {
    if (!cleanId || completingLoading || reportingLoading) return;
    Alert.alert(
      t('home.report.confirm_title', {
        defaultValue: 'Cancel and report an issue?',
      }),
      t('home.report.confirm_body', {
        defaultValue:
          'The clean will be cancelled and our team will follow up. This cannot be undone.',
      }),
      [
        { text: t('common.no', { defaultValue: 'No' }), style: 'cancel' },
        {
          text: t('common.yes', { defaultValue: 'Yes' }),
          style: 'destructive',
          onPress: () => setReportModalOpen(true),
        },
      ],
    );
  }, [cleanId, completingLoading, reportingLoading, t]);

  const submitReportIssue = useCallback(
    async (reason: string) => {
      if (!cleanId || reportSubmitting) return;
      setReportSubmitting(true);
      setReportingLoading(true);
      setLoadingLabel(t('home.loading.reporting', { defaultValue: 'Submitting report…' }));
      try {
        await dispatch(
          contactMe({
            payload: {
              task_type_id: 5,
              reason: 'report_issue',
              clean_id: String(cleanId),
              message: reason,
            },
            callBack: () => {
              dispatch(
                cancelClean({
                  payload: { id: String(cleanId), status: 5, review_rating: 0 },
                  navigation,
                }),
              );
              userInitiatedSearchRef.current = false;
              setReportModalOpen(false);
              setReportSubmitting(false);
              setReportingLoading(false);
              setLoadingLabel(null);
              setIsMatched(false);
              setIsSearching(false);
              setShowAmendView(false);
              setAmendDiff(null);
              setTimeLeft(SEARCH_TIMEOUT_S);
              setAmendTimeLeft(AMEND_TIMEOUT_S);
              setSearchDeadline(null);
              lastReSearchKeyRef.current = null;
              setExpiredCleanId(null);
              resetBookingForm();
              clearNoCleanerDismissed(cleanId);
              setTimeout(() => sheetRef.current?.snapToIndex(0), 200);
              setTimeout(() => {
                setTimeout(() => {
                  Alert.alert(
                    t('home.report.submitted_title', {
                      defaultValue: 'Report submitted',
                    }),
                    t('home.report.submitted_body', {
                      defaultValue:
                        'Your report has been submitted and the clean has been cancelled.',
                    }),
                  );
                }, 200);
              }, 200);
            },
          }),
        ).unwrap();
      } catch {
        setReportSubmitting(false);
        setReportingLoading(false);
        setLoadingLabel(null);
      }
    },
    [
      cleanId,
      dispatch,
      navigation,
      reportSubmitting,
      t,
      resetBookingForm,
      clearNoCleanerDismissed,
    ],
  );

  /* ───────────────── Referral cleanup on mount ───────────────── */

  const referralCleanupOnMountRef = useRef(false);
  useEffect(() => {
    if (referralCleanupOnMountRef.current) return;
    referralCleanupOnMountRef.current = true;

    setPromo(null);
    setSavedAmount(0);
    setOriginalAmount(0);
    promoCodeRef.current = null;

    (async () => {
      try {
        await Client<any>({
          method: 'DELETE',
          path: REMOVE_REFERRAL,
          processError: false,
        });
      } catch {}
    })();
  }, []);

  /* ───────────────── NO-ACTIVE-CLEAN / CLEANER-DROP TERMINAL RESET ───────────────── */

  useEffect(() => {
    if (bookingInFlight || retryLoading) return;
    if (noCleanerVisible) return;
    if (cancellingLoading || completingLoading || reportingLoading) return;
    if (Date.now() < suppressNoActiveCleanBounceUntilRef.current) return;

    const ended = cleanData != null && ENDED_STATUSES.includes(Number(cleanStatus));
    const noActiveClean = cleanData == null;

    if (
      (noActiveClean || ended || cleanerDroppedOut) &&
      (isMatched || isSearching || showAmendView)
    ) {
      if (cleanerDroppedOut && cleanId != null) {
        droppedOutHandledRef.current.add(String(cleanId));
      }
      userInitiatedSearchRef.current = false;
      setIsMatched(false);
      setIsSearching(false);
      setShowAmendView(false);
      setAmendDiff(null);
      setTimeLeft(SEARCH_TIMEOUT_S);
      setAmendTimeLeft(AMEND_TIMEOUT_S);
      setSearchDeadline(null);
      lastReSearchKeyRef.current = null;
      clearPersistedSearchStart();
      setTimeout(() => sheetRef.current?.snapToIndex(0), 150);
    }
  }, [
    cleanData,
    cleanStatus,
    cleanerStatus,
    isMatched,
    isSearching,
    showAmendView,
    bookingInFlight,
    retryLoading,
    noCleanerVisible,
    cancellingLoading,
    completingLoading,
    reportingLoading,
    cleanId,
    cleanerDroppedOut,
    clearPersistedSearchStart,
  ]);

  /* ───────────────── Complete-clean handler ───────────────── */

  const onCompleteCleaning = useCallback(() => {
    if (!cleanId || completingLoading || reportingLoading) return;
    Alert.alert(
      t('home.matched.end_confirm_title', { defaultValue: 'End this clean?' }),
      t('home.matched.end_confirm_body', {
        defaultValue:
          'The cleaner will be notified and the clean will be marked as completed. You will be asked to rate the cleaner.',
      }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('home.matched.end_confirm_action', { defaultValue: 'End clean' }),
          style: 'destructive',
          onPress: async () => {
            setCompletingLoading(true);
            setLoadingLabel(t('home.loading.completing', { defaultValue: 'Completing…' }));
            try {
              await dispatch(
                endClean({
                  payload: {
                    id: String(cleanId),
                    status: 7,
                    review_rating: 0,
                    review_comment: '',
                    comments: '',
                  },
                  navigation,
                }),
              ).unwrap();
              clearPersistedSearchStart();
              clearNoCleanerDismissed(cleanId);
            } catch {
            } finally {
              setCompletingLoading(false);
              setLoadingLabel(null);
            }
          },
        },
      ],
    );
  }, [
    cleanId,
    dispatch,
    navigation,
    t,
    completingLoading,
    reportingLoading,
    clearPersistedSearchStart,
    clearNoCleanerDismissed,
  ]);

  const handleCancelSearch = useCallback(() => {
    userInitiatedSearchRef.current = false;
    setIsSearching(false);
    setIsMatched(false);
    setShowAmendView(false);
    setTimeLeft(SEARCH_TIMEOUT_S);
    setAmendTimeLeft(AMEND_TIMEOUT_S);
    setAmendDiff(null);
    setSearchDeadline(null);
    lastReSearchKeyRef.current = null;
    resetBookingForm();
  }, [resetBookingForm]);

  const dispatchCancel = useCallback(() => {
    if (!cleanId) {
      resetBookingForm();
      setIsSearching(false);
      setIsMatched(false);
      setShowAmendView(false);
      setSearchDeadline(null);
      setTimeLeft(SEARCH_TIMEOUT_S);
      setAmendTimeLeft(AMEND_TIMEOUT_S);
      lastReSearchKeyRef.current = null;
      return;
    }
    if (cancellingLoading) return;
    setCancellingLoading(true);
    setLoadingLabel(t('home.loading.cancelling', { defaultValue: 'Cancelling…' }));

    Promise.resolve(
      dispatch(
        cancelClean({
          payload: { id: String(cleanId), status: 5, review_rating: 0 },
          navigation,
        }),
      ),
    )
      .unwrap()
      .catch(() => {})
      .finally(() => {
        userInitiatedSearchRef.current = false;
        setCancellingLoading(false);
        setLoadingLabel(null);
      });
  }, [cleanId, dispatch, navigation, t, cancellingLoading, resetBookingForm]);

  const handleAcceptAmend = useCallback(async () => {
    if (!cleanAmend?.id) return;
    setLoadingLabel(
      t('home.loading.accepting_amend', { defaultValue: 'Accepting amendment…' }),
    );
    try {
      await dispatch(
        acceptAmend({
          payload: { status: 1, notes: '' },
          callBack: () => {
            setShowAmendView(false);
            setAmendDiff(null);
          },
        }),
      ).unwrap();
    } catch {
    } finally {
      setLoadingLabel(null);
    }
  }, [cleanAmend?.id, dispatch, t]);

  const handleDeclineAmend = useCallback(async () => {
    if (!cleanAmend?.id) return;
    setLoadingLabel(
      t('home.loading.declining_amend', { defaultValue: 'Declining amendment…' }),
    );
    try {
      await dispatch(
        declineAmend({
          payload: { status: 2, notes: '' },
          callBack: () => {
            setShowAmendView(false);
            setAmendDiff(null);
            setIsMatched(false);
            handleCancelSearch();
          },
        }),
      ).unwrap();
    } catch {
    } finally {
      setLoadingLabel(null);
    }
  }, [cleanAmend?.id, dispatch, t, handleCancelSearch]);

  const handleRemovePromo = useCallback(async () => {
    if (isApplyingPromoRef.current) return;

    const codeToRemove = promo?.code;
    if (!codeToRemove) return;

    isApplyingPromoRef.current = true;

    const requestId = ++estimateRequestId.current;
    if (estimateDebounceRef.current) {
      clearTimeout(estimateDebounceRef.current);
      estimateDebounceRef.current = null;
    }
    setPromo(null);
    promoCodeRef.current = null;
    setSavedAmount(0);
    setOriginalAmount(0);
    setLoadingLabel(t('home.loading.removing_promo', { defaultValue: 'Removing promo…' }));

    try {
      await Client<any>({
        method: 'DELETE',
        path: REMOVE_REFERRAL,
        processError: false,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        t('home.errors.promo_remove_failed', {
          defaultValue: 'Could not remove the promo code. Please try again.',
        });
      Alert.alert(t('errors.generic', { defaultValue: 'Something went wrong' }), String(msg));
      setPromo({ code: codeToRemove });
      isApplyingPromoRef.current = false;
      setLoadingLabel(null);
      return;
    }

    try {
      const payload = buildPayload();
      if (!payload) {
        isApplyingPromoRef.current = false;
        setLoadingLabel(null);
        return;
      }
      (payload as any).referral_code = null;

      setEstimateLoading(true);
      setEstimateError(null);

      const res = await Client<any>({
        method: 'POST',
        path: CALCULATE_PRICE,
        data: payload,
        processError: false,
      });

      if (requestId !== estimateRequestId.current) return;

      const cleanObj = unwrapClean(res?.data);
      const price = interpretPrice(cleanObj);
      setEstimatedAmount(price.preTax);
      setOriginalAmount(price.preTaxOriginal);
      setSavedAmount(price.saved);
      if (price.currency) setEstimateCurrency(price.currency);
    } catch (err: any) {
      setEstimateError(
        String(
          err?.response?.data?.message ??
            err?.message ??
            t('home.estimate.error', { defaultValue: 'Could not get price' }),
        ),
      );
    } finally {
      setEstimateLoading(false);
      setLoadingLabel(null);
      isApplyingPromoRef.current = false;
    }
  }, [promo?.code, buildPayload, t]);

  const handlePromoValidate = useCallback(
    async (code: string): Promise<AppliedPromo | null> => {
      try {
        const res = await Client<any>({
          method: 'POST',
          path: APPLY_REFERRAL,
          data: { referral_code: code },
          processError: false,
        });
        const data = res?.data ?? {};
        if (data?.status === 'error') throw new Error(data?.message ?? 'Invalid code');
        const isSuccess =
          data?.status === 'success' ||
          (typeof data?.message === 'string' && data.message.length > 0);
        if (!isSuccess) throw new Error(data?.message ?? 'Invalid code');
        promoCodeRef.current = code;
        return {
          code,
          percentOff: data?.percent_off != null ? Number(data.percent_off) : undefined,
          amountOff: data?.amount_off != null ? Number(data.amount_off) : undefined,
          description:
            data?.message ??
            t('home.promo.discount_applied', { defaultValue: 'Discount applied' }),
        };
      } catch (err: any) {
        const msg = err?.response?.data?.message ?? err?.message ?? 'Invalid code';
        throw new Error(String(msg));
      }
    },
    [t],
  );

  const applyPromo = useCallback(
    async (p: AppliedPromo) => {
      if (isApplyingPromoRef.current) return;
      isApplyingPromoRef.current = true;

      const requestId = ++estimateRequestId.current;
      if (estimateDebounceRef.current) {
        clearTimeout(estimateDebounceRef.current);
        estimateDebounceRef.current = null;
      }
      setPromo(p);
      setLoadingLabel(t('home.loading.applying_promo', { defaultValue: 'Applying promo…' }));

      try {
        const payload = buildPayload();
        if (!payload) {
          isApplyingPromoRef.current = false;
          setLoadingLabel(null);
          return;
        }
        (payload as any).referral_code = p.code;
        setEstimateLoading(true);
        setEstimateError(null);

        const res = await Client<any>({
          method: 'POST',
          path: CALCULATE_PRICE,
          data: payload,
          processError: false,
        });
        if (requestId !== estimateRequestId.current) return;

        const cleanObj = unwrapClean(res?.data);
        const price = interpretPrice(cleanObj);
        setEstimatedAmount(price.preTax);
        setOriginalAmount(price.preTaxOriginal);
        setSavedAmount(price.saved);
        if (price.currency) setEstimateCurrency(price.currency);
      } catch (err: any) {
        setEstimateError(
          String(
            err?.response?.data?.message ??
              err?.message ??
              t('home.estimate.error', { defaultValue: 'Could not get price' }),
          ),
        );
      } finally {
        setEstimateLoading(false);
        setLoadingLabel(null);
        isApplyingPromoRef.current = false;
      }
    },
    [buildPayload, t],
  );

  /* ───────────────── Estimate effect #2 (duplicate of #1) ───────────────── */

  useEffect(() => {
    if (isApplyingPromoRef.current) return;
    if (!picked || !cleanType) {
      setEstimatedAmount(0);
      setOriginalAmount(0);
      setSavedAmount(0);
      setEstimateError(null);
      setEstimateLoading(false);
      return;
    }
    const payload = buildPayload();
    if (!payload) return;
    if (estimateDebounceRef.current) clearTimeout(estimateDebounceRef.current);
    const requestId = ++estimateRequestId.current;
    setEstimateLoading(true);
    setEstimateError(null);

    estimateDebounceRef.current = setTimeout(async () => {
      try {
        const res = await Client<any>({
          method: 'POST',
          path: CALCULATE_PRICE,
          data: payload,
          processError: false,
        });
        if (requestId !== estimateRequestId.current) return;
        const cleanObj = unwrapClean(res?.data);
        const price = interpretPrice(cleanObj);
        setEstimatedAmount(price.preTax);
        setOriginalAmount(price.preTaxOriginal);
        setSavedAmount(price.saved);
        if (price.currency) setEstimateCurrency(price.currency);
      } catch (err: any) {
        if (requestId !== estimateRequestId.current) return;
        setEstimateError(
          String(
            err?.response?.data?.message ??
              err?.message ??
              t('home.estimate.error', { defaultValue: 'Could not get price' }),
          ),
        );
      } finally {
        if (requestId === estimateRequestId.current) setEstimateLoading(false);
      }
    }, ESTIMATE_DEBOUNCE_MS);

    return () => {
      if (estimateDebounceRef.current) clearTimeout(estimateDebounceRef.current);
    };
  }, [buildPayload, picked, cleanType, t, promo?.code]);

  /* ───────────────── Stripe payment ───────────────── */

  const runPayment = useCallback(
    async (args: { customer: string; ephemeralKey: string; clientSecret: string }) => {
      const init = await initPaymentSheet({
        merchantDisplayName: 'SwipeKlin',
        customerId: args.customer,
        customerEphemeralKeySecret: args.ephemeralKey,
        paymentIntentClientSecret: args.clientSecret,
        allowsDelayedPaymentMethods: false,
        returnURL: 'www.swipeklin.com://dashboard',
      });
      if (init.error) throw new Error(init.error.message);
      const result = await presentPaymentSheet();
      if (result.error) throw new Error(result.error.message);
    },
    [initPaymentSheet, presentPaymentSheet],
  );

  /* ───────────────── Book handler ───────────────── */

  const handleBook = useCallback(async () => {
    if (bookingRef.current || bookingInFlight) return;
    if (Date.now() - lastBookedAtRef.current < DUPLICATE_GUARD_MS) {
      Alert.alert(
        t('home.errors.already_in_progress_title', {
          defaultValue: 'Request already in progress',
        }),
        t('home.errors.already_in_progress_body', {
          defaultValue:
            'You already have a clean in progress. Cancel it from the sheet if you want to start a new one.',
        }),
      );
      return;
    }

    const cleanBelongsToDroppedOut =
      cleanId != null &&
      (droppedOutHandledRef.current.has(String(cleanId)) || cleanerDroppedOutRaw);

    const existingCleanAlive =
      cleanId != null &&
      !ENDED_STATUSES.includes(Number(cleanStatus)) &&
      !isCleanDead(cleanData) &&
      !cleanBelongsToDroppedOut;

    if (existingCleanAlive) {
      const cStatus = Number(cleanerStatus);
      if (cStatus >= 1) {
        setIsMatched(true);
        setIsSearching(false);
        setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 0);
      } else {
        setIsSearching(true);
        setIsMatched(false);
        setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 0);
      }
      Alert.alert(
        t('home.errors.already_in_progress_title', {
          defaultValue: 'Request already in progress',
        }),
        t('home.errors.already_in_progress_body', {
          defaultValue:
            'You already have a clean in progress. Cancel it from the sheet if you want to start a new one.',
        }),
      );
      return;
    } 9334562351

    if (!picked || !cleanType || estimateLoading || estimate <= 0) {
      const message = !picked
        ? t('home.errors.address_required', {
            defaultValue: 'Please enter your address.',
          })
        : !cleanType
        ? t('home.errors.service_required', {
            defaultValue: 'Please choose a cleaning service.',
          })
        : estimateLoading
        ? t('home.swipe.hint_loading', { defaultValue: 'Calculating price…' })
        : estimateError ??
          t('home.errors.price_failed', {
            defaultValue: 'Could not get price. Please try again.',
          });
      Alert.alert(t('errors.generic', { defaultValue: 'Something went wrong' }), message);
      return;
    }

    const payload = buildPayload();
    if (!payload) return;

    if ((payload.type === 1 || payload.type === 2) && payload.schedule_date) {
      const ts = new Date(payload.schedule_date).getTime();
      if (!Number.isFinite(ts) || ts < Date.now() + 5 * 60 * 1000) {
        return Alert.alert(
          t('errors.generic', { defaultValue: 'Something went wrong' }),
          t('home.errors.schedule_5_min', {
            defaultValue: 'Please choose a time at least 5 minutes from now.',
          }),
        );
      }
    }

    bookingRef.current = true;
    lastBookedAtRef.current = Date.now();
    setBookingInFlight(true);

    if (cleanId != null) noCleanerFiredForCleanRef.current.delete(String(cleanId));

    userInitiatedSearchRef.current = true;
    setIsMatched(false);
    setShowAmendView(false);
    setIsSearching(true);
    setTimeLeft(SEARCH_TIMEOUT_S);
    setSearchDeadline(Date.now() + SEARCH_TIMEOUT_S * 1000);
    persistSearchStart(cleanId);
    setAmendDiff(null);
    lastReSearchKeyRef.current = null;
    setExpiredCleanId(null);
    clearNoCleanerDismissed(cleanId);
    setLoadingLabel(
      t('home.loading.finding_cleaner', { defaultValue: 'Please wait...' }),
    );
    setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 0);

    const isScheduledBooking =
      frequency.kind === 'recurring' || frequency.kind === 'custom';

    try {
      const calc = await dispatch(cleanCalculate({ data: payload, navigation })).unwrap();
      const cleanObj = unwrapClean(calc);
      const finalPrice = interpretPrice(cleanObj);
      const cleanAmount =
        finalPrice.discounted > 0 ? finalPrice.discounted : finalPrice.preTax;

      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
        throw new Error(
          t('home.errors.price_failed', {
            defaultValue: 'Could not get price. Please try again.',
          }),
        );
      }

      const returned = await dispatch(
        clean({
          data: { ...payload, amount: cleanAmount },
          navigation,
          callBack: () => {},
        }),
      ).unwrap();

      const createdClean = returned?.clean ?? null;
      const payment = createdClean?.payment ?? null;

      if (isScheduledBooking && !createdClean?.id) {
        userInitiatedSearchRef.current = false;
        setIsSearching(false);
        setIsMatched(false);
        setSearchDeadline(null);
        clearPersistedSearchStart();

        const scheduleRaw = payload.schedule_date || '';
        let whenLabel: string | undefined;
        if (scheduleRaw) {
          const d = new Date(scheduleRaw);
          if (Number.isFinite(d.getTime())) {
            whenLabel = d.toLocaleString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
          }
        }
        const freqLabel =
          frequency.kind === 'custom'
            ? t('bookingSuccess.custom', { defaultValue: 'Custom schedule' })
            : RECURRING_LABELS[frequency.interval ?? 'weekly'] ??
              t('home.frequency.recurring', { defaultValue: 'Recurring' });

        resetBookingForm();

        suppressNoActiveCleanBounceUntilRef.current = Date.now() + 60_000;

        navigation.navigate('BookingSuccess', {
          summary: {
            cleanTypeName: cleanType?.name,
            location: picked?.label,
            when: whenLabel,
            frequencyLabel: freqLabel,
            amount: cleanAmount,
            currency: finalPrice.currency ?? estimateCurrency,
          },
        });

        lastBookedAtRef.current = Date.now();
        return;
      }

      if (payment?.status === 'pending' && createdClean?.id) {
        try {
          const setup = await Client<any>({
            method: 'POST',
            path: PAYMENT_SHEET_SETUP,
            data: { clean_id: createdClean.id },
            processError: false,
          });
          await runPayment(setup.data);
          await dispatch(
            clean({
              data: {
                ...payload,
                amount: cleanAmount,
                payment_intent_id: payment?.payment_intent?.id,
              },
              navigation,
              callBack: () => {},
            }),
          ).unwrap();
        } catch (paymentErr: any) {
          const msg =
            paymentErr?.response?.data?.message ??
            paymentErr?.message ??
            t('home.errors.payment_failed', {
              defaultValue:
                'Payment setup failed. Your booking is pending — check Bookings to complete payment.',
            });
          Alert.alert(
            t('errors.generic', { defaultValue: 'Something went wrong' }),
            String(msg),
          );
          processError(paymentErr);
        }
      }

      try {
        await dispatch(getClean()).unwrap();
      } catch {}

      lastBookedAtRef.current = Date.now();
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        err?.response?.data?.error ??
        err?.message ??
        t('home.errors.generic', { defaultValue: 'Something went wrong' });
      Alert.alert(
        t('errors.generic', { defaultValue: 'Something went wrong' }),
        String(message),
      );
      processError(err);
      userInitiatedSearchRef.current = false;
      setIsSearching(false);
      setSearchDeadline(null);
      clearPersistedSearchStart();
    } finally {
      bookingRef.current = false;
      setBookingInFlight(false);
      setLoadingLabel(null);
    }
  }, [
    picked,
    cleanType,
    estimateLoading,
    estimate,
    estimateError,
    buildPayload,
    dispatch,
    navigation,
    runPayment,
    t,
    FIT_INDEX,
    cleanId,
    cleanStatus,
    cleanData,
    cleanerStatus,
    cleanerDroppedOutRaw,
    persistSearchStart,
    clearPersistedSearchStart,
    clearNoCleanerDismissed,
    bookingInFlight,
    frequency.kind,
    frequency.interval,
    resetBookingForm,
    estimateCurrency,
  ]);

  /* ───────────────── Try-again handler ───────────────── */

  const handleTryAgain = useCallback(async () => {
    if (retryLoading || contactMeLoading) return;

    if (cleanId != null) {
      clearNoCleanerDismissed(cleanId);
      noCleanerFiredForCleanRef.current.delete(String(cleanId));
    }
    closeNoCleaner();

    userInitiatedSearchRef.current = true;
    setIsMatched(false);
    setShowAmendView(false);
    setExpiredCleanId(null);
    setAmendDiff(null);
    lastReSearchKeyRef.current = null;
    setIsSearching(true);
    setSearchDeadline(Date.now() + SEARCH_TIMEOUT_S * 1000);
    setTimeLeft(SEARCH_TIMEOUT_S);
    persistSearchStart(cleanId);
    setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 0);

    setRetryLoading(true);
    setLoadingLabel(t('home.loading.retrying', { defaultValue: 'Retrying…' }));
    beginRetryGrace();

    const ensureFormReady = async (): Promise<boolean> => {
      if (picked && cleanType) return true;
      try {
        const raw = await AsyncStorage.getItem(BOOKING_FORM_KEY);
        if (!raw) return false;
        const saved = JSON.parse(raw);
        if (saved?.picked) setPicked(saved.picked);
        if (saved?.cleanType) setCleanType(saved.cleanType);
        if (saved?.rooms) setRooms(clampRooms(saved.rooms));
        if (saved?.extras) setExtras(saved.extras);
        if (saved?.frequency) setFrequency(saved.frequency);
        if (saved?.date) setDate(new Date(saved.date));
        if (saved?.time) setTime(saved.time);
        if (saved?.frequencyId) setFrequencyId(saved.frequencyId);
        if (saved?.notes) setNotes(saved.notes);
        await new Promise((r) => setTimeout(r, 50));
        return !!(saved?.picked && saved?.cleanType);
      } catch {
        return false;
      }
    };

    try {
      const hasCleanId = cleanId != null;
      const cleanIsDead = isCleanDead(cleanData);

      if (!hasCleanId || cleanIsDead) {
        const ready = await ensureFormReady();
        if (!ready) {
          setRetryLoading(false);
          setLoadingLabel(null);
          setIsSearching(false);
          setSearchDeadline(null);
          setNoCleanerVisible(true);
          Alert.alert(
            t('errors.generic', { defaultValue: 'Something went wrong' }),
            t('home.errors.address_required', {
              defaultValue: 'Please enter your address again.',
            }),
          );
          return;
        }
        handleBook().catch(() => {});
        return;
      }

      let callbackFired = false;
      await Promise.race([
        dispatch(
          retryClean({
            cleanId: String(cleanId),
            navigation,
            callBack: () => {
              callbackFired = true;
              userInitiatedSearchRef.current = true;
              beginRetryGrace(4000);
              setTimeLeft(SEARCH_TIMEOUT_S);
              setSearchDeadline(Date.now() + SEARCH_TIMEOUT_S * 1000);
              persistSearchStart(cleanId);
              clearNoCleanerDismissed(cleanId);
              noCleanerFiredForCleanRef.current.delete(String(cleanId));
              lastReSearchKeyRef.current = null;
              setIsSearching(true);
              setIsMatched(false);
              setExpiredCleanId(null);
            },
          }),
        ).unwrap(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('retryClean-timeout')), 15000),
        ),
      ]);

      if (!callbackFired) {
        const ready = await ensureFormReady();
        if (ready) handleBook().catch(() => {});
        else {
          setIsSearching(false);
          setSearchDeadline(null);
          setNoCleanerVisible(true);
        }
      }
    } catch {
      const ready = await ensureFormReady();
      if (ready) handleBook().catch(() => {});
      else {
        setIsSearching(false);
        setSearchDeadline(null);
        setNoCleanerVisible(true);
      }
    } finally {
      setRetryLoading(false);
      setLoadingLabel(null);
    }
  }, [
    retryLoading,
    contactMeLoading,
    cleanId,
    cleanData,
    picked,
    cleanType,
    dispatch,
    navigation,
    handleBook,
    t,
    closeNoCleaner,
    beginRetryGrace,
    persistSearchStart,
    clearNoCleanerDismissed,
    FIT_INDEX,
  ]);

  /* ───────────────── Contact me ───────────────── */

  const handleContactMe = useCallback(async () => {
    if (contactMeLoading || retryLoading) return;
    markNoCleanerDismissed(cleanId);
    closeNoCleaner();
    setContactMeLoading(true);
    setLoadingLabel(t('home.loading.contacting', { defaultValue: 'Sending request…' }));
    try {
      await dispatch(
        contactMe({
          payload: {
            task_type_id: 5,
            reason: 'failed_matching',
            ...(cleanId ? { clean_id: String(cleanId) } : {}),
          },
          callBack: () => {},
        }),
      ).unwrap();
      setTimeout(() => {
        setTimeout(() => {
          Alert.alert(
            t('contactMe.thank_you_title', { defaultValue: 'Thank you' }),
            t('contactMe.request_sent_body', {
              defaultValue:
                'A member of our team will contact you shortly to schedule your request.',
            }),
          );
        }, 200);
      }, 200);
    } catch {
    } finally {
      setContactMeLoading(false);
      setLoadingLabel(null);
    }
  }, [
    cleanId,
    dispatch,
    t,
    contactMeLoading,
    retryLoading,
    closeNoCleaner,
    markNoCleanerDismissed,
  ]);

  var beginRetryGrace = useCallback((ms = 4000) => {
    retryGraceUntilRef.current = Date.now() + ms;
    setRetryGraceTick((t) => t + 1);
    setTimeout(() => setRetryGraceTick((t) => t + 1), ms + 50);
  }, []);

  const inRetryGrace = useCallback(() => Date.now() < retryGraceUntilRef.current, []);

  /* ───────────────── Derived render values ───────────────── */

  const swipeDisabled =
    !picked || !cleanType || pending || bookingInFlight || estimateLoading || estimate <= 0;

  const swipeDisabledHint = bookingInFlight
    ? t('home.swipe.booking', { defaultValue: 'Starting your booking…' })
    : !picked
    ? t('home.swipe.hint_address', { defaultValue: 'Enter your address to see pricing' })
    : !cleanType
    ? t('home.swipe.hint_service', { defaultValue: 'Choose a cleaning service' })
    : estimateLoading
    ? t('home.swipe.hint_loading', { defaultValue: 'Calculating price…' })
    : estimate <= 0
    ? estimateError ??
      t('home.swipe.hint_price_failed', { defaultValue: 'Could not calculate price' })
    : undefined;

  const priceDisplay = useCallback((): number => {
    const fromClean = Number(cleanData?.amount_total ?? cleanData?.amount);
    if (Number.isFinite(fromClean) && fromClean > 0) return fromClean;
    return Number(estimatedAmount ?? 0);
  }, [cleanData, estimatedAmount]);

  const renderedReportVisible = reportModalOpen && !loadingLabel;
  const renderedTipVisible =
    showTipModal && !!pendingRating && !tipHandled && !loadingLabel && !reportModalOpen;
  const renderedAddressVisible =
    addressModalOpen && !loadingLabel && !reportModalOpen && !renderedTipVisible;
  const renderedServiceVisible =
    sheetKind === 'service' &&
    !loadingLabel &&
    !reportModalOpen &&
    !renderedTipVisible &&
    !renderedAddressVisible;
  const renderedScheduleVisible =
    sheetKind === 'schedule' &&
    !loadingLabel &&
    !reportModalOpen &&
    !renderedTipVisible &&
    !renderedAddressVisible;
  const renderedNoCleanerVisible =
    noCleanerVisible &&
    !dismissingNoCleaner &&
    !reportModalOpen &&
    !renderedTipVisible &&
    !renderedAddressVisible &&
    !renderedServiceVisible &&
    !renderedScheduleVisible;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        pointerEvents={sheetIndex > 0 ? 'none' : 'auto'}
        initialRegion={DEFAULT_REGION}
        rotateEnabled
        onPanDrag={() => {
          if (followModeRef.current !== 'off') setFollowMode('off');
        }}
        pitchEnabled
        toolbarEnabled={false}
        showsCompass
        showsUserLocation={false}
        showsMyLocationButton={false}
        userInterfaceStyle={Platform.OS === 'ios' ? mapUI : undefined}
        customMapStyle={
          Platform.OS === 'android' ? (isDark ? GOOGLE_DARK_STYLE : []) : undefined
        }
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        onMapReady={() => setMapReady(true)}
      >
        {cleanDestination && (
          <Marker
            coordinate={cleanDestination}
            tracksViewChanges
            zIndex={500}
            title="Cleaning location"
            description={picked?.label ?? cleanData?.location ?? 'Your home'}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="home" size={16} color="#FFFFFF" />
            </View>
          </Marker>
        )}
        {currentLocation && (
          <MarkerAnimated
            coordinate={dotRegion as any}
            anchor={{ x: 0.5, y: 0.5 }}
            flat
            tracksViewChanges
          >
            <PulsingDot heading={currentLocation.heading} />
          </MarkerAnimated>
        )}
        {isMatched &&
          cleanerOrigin &&
          (cleanerStatus === 1 || cleanerStatus === 2) && (
            <Marker
              coordinate={{ latitude: cleanerOrigin.lat, longitude: cleanerOrigin.lng }}
              tracksViewChanges
              zIndex={1000}
              title="Cleaner"
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#EF4444',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialCommunityIcons name="account" size={30} color="#FFFFFF" />
              </View>
            </Marker>
          )}
        {isMatched &&
          (cleanerStatus === 1 || cleanerStatus === 2) &&
          directionsOrigin &&
          cleanDestination && (
            <MapViewDirections
              origin={directionsOrigin}
              destination={cleanDestination}
              apikey={GOOGLE_MAPS_APIKEY}
              strokeWidth={5}
              strokeColor={colors.primary}
              precision="high"
              timePrecision="now"
              mode="DRIVING"
              onReady={(result) => {
                const km = Number(result?.distance);
                const mins = Number(result?.duration);
                if (Number.isFinite(km)) setDistanceKm(km);
                if (Number.isFinite(mins)) {
                  const wholeMin = Math.floor(mins);
                  const secPart = Math.round((mins - wholeMin) * 60);
                  setEtaMin(wholeMin);
                  setEtaSec(secPart);
                }
              }}
              onError={() => {}}
            />
          )}
      </MapView>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: Platform.OS === 'ios' ? 52 : 36,
          left: spacing.md,
          right: spacing.md,
          zIndex: 10,
        }}
      >
        <Pressable
          onPress={() => navigation.getParent()?.navigate('Tabs', { screen: 'Profile' })}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'center',
            backgroundColor: colors.surface,
            paddingVertical: spacing.sm,
            paddingLeft: spacing.sm,
            paddingRight: spacing.md,
            borderRadius: 24,
            gap: spacing.sm,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.18,
            shadowRadius: 14,
            elevation: 10,
          }}
        >
          <Avatar
            name={
              `${existing?.first_name ?? ''} ${existing?.last_name ?? ''}`.trim() || 'You'
            }
            uri={existing?.avatar}
            size={32}
          />
          <View>
            <Text style={{ fontSize: 10, lineHeight: 13, color: colors.textMuted }}>
              {t('home.greeting', {
                name: existing?.first_name ?? '',
                defaultValue: 'Hi, {{name}}',
              })}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 13,
                fontWeight: '600',
                marginTop: 1,
                color: colors.textPrimary,
              }}
            >
              {existing?.first_name} {existing?.last_name}
            </Text>
          </View>
        </Pressable>
      </View>

      <BottomSheet
        ref={sheetRef}
        snapPoints={snapPoints}
        initialIndex={0}
        onIndexChange={setSheetIndex}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HomeSheet
            picked={picked}
            cleanType={cleanType}
            rooms={rooms}
            extras={extras}
            frequency={frequency}
            date={date}
            time={time}
            frequencyId={frequencyId}
            notes={notes}
            estimate={priceDisplay()}
            estimateLoading={estimateLoading}
            estimateError={estimateError}
            estimateCurrency={estimateCurrency}
            originalAmount={originalAmount}
            discountedAmount={estimatedAmount}
            savedAmount={savedAmount}
            promo={promo}
            currentStep={currentStep}
            isSearching={isSearching}
            isMatched={isMatched}
            showAmendView={false}
            timeLeft={timeLeft}
            amendTimeLeft={amendTimeLeft}
            cleanData={cleanData}
            activeCleaner={activeCleaner}
            amend={amend}
            amendDiff={amendDiff}
            unreadChatCount={unreadChatCount}
            sheetIndex={sheetIndex}
            onSheetScroll={onSheetScroll}
            onContentLayout={onContentLayout}
            onOpenAddress={() => setAddressModalOpen(true)}
            onClearAddress={clearAddress}
            onOpenService={openService}
            onClearService={clearService}
            onOpenSchedule={openSchedule}
            onClearFrequency={clearFrequency}
            completingLoading={completingLoading}
            reportingLoading={reportingLoading}
            cancellingLoading={cancellingLoading}
            onCancelClean={onCancelClean}
            onBook={handleBook}
            onCancelSearch={dispatchCancel}
            onOpenMaps={openMaps}
            onOpenChat={onOpenChat}
            onCompleteCleaning={onCompleteCleaning}
            onAcceptAmend={handleAcceptAmend}
            onReportIssue={onReportIssue}
            onDeclineAmend={handleDeclineAmend}
            onApplyPromo={applyPromo}
            onRemovePromo={handleRemovePromo}
            onValidatePromo={handlePromoValidate}
            swipeDisabled={swipeDisabled}
            swipeDisabledHint={swipeDisabledHint}
            distanceKm={distanceKm}
            etaMin={etaMin}
            etaSec={etaSec}
            trackingStale={!!cleanerOrigin?.isStale}
            bookingInFlight={bookingInFlight}
          />
        </KeyboardAvoidingView>
      </BottomSheet>

      <ServicePickerModal
        visible={renderedServiceVisible}
        insetsTop={insets.top}
        insetsBottom={insets.bottom}
        cleanTypes={cleanTypes}
        cleanType={cleanType}
        rooms={rooms}
        extras={extras}
        onSelectType={(c) => setCleanType(c)}
        onChangeRooms={setRooms}
        onChangeExtras={setExtras}
        onClose={() => setSheetKind(null)}
      />

      <SchedulePickerModal
        visible={renderedScheduleVisible}
        insetsTop={insets.top}
        insetsBottom={insets.bottom}
        frequency={frequency}
        date={date}
        time={time}
        frequencyId={frequencyId}
        notes={notes}
        isOneTime={isOneTime}
        onFrequency={setFrequency}
        onDate={setDate}
        onTime={setTime}
        onFrequencyId={setFrequencyId}
        onNotes={setNotes}
        onClose={() => setSheetKind(null)}
      />

      <AddressModal
        visible={renderedAddressVisible}
        initial={picked}
        onClose={() => setAddressModalOpen(false)}
        onConfirm={handleAddressConfirm}
        currentSnapshot={{
          cleanTypeId: cleanType?.id,
          cleanTypeName: cleanType?.name,
          rooms: {
            bedrooms: rooms.bedrooms,
            washrooms: rooms.washrooms,
            kitchens: rooms.kitchens,
            otherRooms: rooms.otherRooms,
            livingRooms: rooms.livingRooms,
            diningRooms: rooms.diningRooms,
            laundryRooms: rooms.laundryRooms,
            officeRooms: rooms.officeRooms,
          },
          extras: {
            refrigerators: extras.refrigerators,
            stoves: extras.stoves,
            dishWasher: extras.dishWasher,
            microwave: extras.microwave,
          },
          frequencyKind: frequency.kind,
          frequencyInterval: frequency.interval,
          notes,
        }}
        onRestoreSnapshot={(snap) => {
          const typeChanged =
            snap.cleanTypeId != null && snap.cleanTypeId !== cleanType?.id;
          if (typeChanged) {
            const found = cleanTypes.find((ct) => ct.id === snap.cleanTypeId);
            if (found) setCleanType(found);
          }
          const applyRoomsAndExtras = () => {
            if (snap.rooms)
              setRooms((prev) =>
                clampRooms({
                  ...prev,
                  bedrooms: snap.rooms?.bedrooms ?? prev.bedrooms,
                  washrooms: snap.rooms?.washrooms ?? prev.washrooms,
                  kitchens: snap.rooms?.kitchens ?? prev.kitchens,
                  otherRooms: snap.rooms?.otherRooms ?? prev.otherRooms,
                  livingRooms: snap.rooms?.livingRooms ?? prev.livingRooms,
                  diningRooms: snap.rooms?.diningRooms ?? prev.diningRooms,
                  laundryRooms: snap.rooms?.laundryRooms ?? prev.laundryRooms,
                  officeRooms: snap.rooms?.officeRooms ?? prev.officeRooms,
                }),
              );
            if (snap.extras)
              setExtras((prev) => ({
                ...prev,
                refrigerators: snap.extras?.refrigerators ?? prev.refrigerators,
                stoves: snap.extras?.stoves ?? prev.stoves,
                dishWasher: snap.extras?.dishWasher ?? prev.dishWasher,
                microwave: snap.extras?.microwave ?? prev.microwave,
              }));
          };
          if (typeChanged) setTimeout(applyRoomsAndExtras, 0);
          else applyRoomsAndExtras();
          if (snap.frequencyKind)
            setFrequency({
              kind: snap.frequencyKind,
              interval:
                snap.frequencyKind === 'recurring'
                  ? ((snap.frequencyInterval as any) ?? 'weekly')
                  : undefined,
            });
          if (snap.notes != null) setNotes(snap.notes);
        }}
      />

      <NoCleanerModal
        visible={renderedNoCleanerVisible}
        onTryAgain={handleTryAgain}
        onContactMe={handleContactMe}
        onCancel={() => {
          if (retryLoading || contactMeLoading) return;
          markNoCleanerDismissed(cleanId);
          closeNoCleaner();
          resetBookingForm();
        }}
        tryAgainLoading={retryLoading}
        contactMeLoading={contactMeLoading}
      />

      {renderedTipVisible && (
        <TipModal
          cleanId={pendingRating}
          cleanAmount={fetchedTipAmount}
          currency={fetchedTipCurrency}
          onDone={handleTip}
          onSkip={handleSkipTip}
        />
      )}

      <ReportIssueModal
        visible={renderedReportVisible}
        submitting={reportSubmitting}
        onClose={() => {
          if (reportSubmitting) return;
          setReportModalOpen(false);
        }}
        onSubmit={submitReportIssue}
      />

      <LoadingOverlay visible={loadingLabel !== null} message={loadingLabel ?? undefined} />
    </View>
  );
}