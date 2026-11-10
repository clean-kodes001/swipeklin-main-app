// Customer/src/components/Home/HomeSheet.tsx
// Renders INSIDE the BottomSheet + service/schedule modals. HomeScreen.tsx owns state.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { radius, useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Avatar, Button, Divider, Input, Text } from '@ui';
import type { CleanExtras, CleanRooms, CleanType } from '../../domain/models/clean';

import RoomCounterGrid from './RoomCounterGrid';
import ExtrasGrid from './ExtrasGrid';
import ScheduleSelector from './ScheduleSelector';
import EstimateCard from './EstimateCard';
import PromoCodeBlock, { AppliedPromo } from './PromoCodeBlock';
import SwipeToFind from './SwipeToFind';
import { formatMoney } from '../../lib/format';
import { TimeValue } from '../../ui/pickers/TimePicker';
import { Image } from 'expo-image';
import { formatDistance } from '../../lib/distanceDisplay';

/* ─────────────── Types & constants ─────────────── */

export type FrequencyKind = 'one_time' | 'recurring' | 'custom';
export type RecurringInterval =
  | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export interface FrequencyValue {
  kind: FrequencyKind;
  interval?: RecurringInterval;
}

export interface RecurringOption {
  key: RecurringInterval;
  labelKey: string;
  labelDefault: string;
  hintKey: string;
  hintDefault: string;
}

export const RECURRING_OPTIONS: RecurringOption[] = [
  { key: 'weekly',      labelKey: 'home.recurring.weekly_label',      labelDefault: 'Every week',      hintKey: 'home.recurring.weekly_hint',      hintDefault: 'Weekly' },
  { key: 'biweekly',    labelKey: 'home.recurring.biweekly_label',    labelDefault: 'Every 2 weeks',   hintKey: 'home.recurring.biweekly_hint',    hintDefault: 'Bi-weekly' },
  { key: 'monthly',     labelKey: 'home.recurring.monthly_label',     labelDefault: 'Every month',     hintKey: 'home.recurring.monthly_hint',     hintDefault: 'Monthly' },
  { key: 'quarterly',   labelKey: 'home.recurring.quarterly_label',   labelDefault: 'Every 3 months',  hintKey: 'home.recurring.quarterly_hint',   hintDefault: 'Quarterly' },
  { key: 'semiannual',  labelKey: 'home.recurring.semiannual_label',  labelDefault: 'Every 6 months',  hintKey: 'home.recurring.semiannual_hint',  hintDefault: 'Semi-annual' },
  { key: 'annual',      labelKey: 'home.recurring.annual_label',      labelDefault: 'Every year',      hintKey: 'home.recurring.annual_hint',      hintDefault: 'Annual' },
];

export const ROOM_LABEL_KEYS: Record<keyof CleanRooms, { key: string; def: string }> = {
  bedrooms:    { key: 'home.rooms.bedrooms',     def: 'Bedrooms' },
  washrooms:   { key: 'home.rooms.washrooms',    def: 'Washrooms' },
  kitchens:    { key: 'home.rooms.kitchens',     def: 'Kitchens' },
  otherRooms:  { key: 'home.rooms.other_rooms',  def: 'Other Rooms' },
  livingRooms: { key: 'home.rooms.living_rooms', def: 'Living/Family Rooms' },
  diningRooms: { key: 'home.rooms.dining_rooms', def: 'Dining Rooms' },
  laundryRooms:{ key: 'home.rooms.laundry_rooms',def: 'Laundry Rooms' },
  officeRooms: { key: 'home.rooms.office_rooms', def: 'Office/Den Rooms' },
};

export const EXTRA_LABEL_KEYS: Record<keyof CleanExtras, { key: string; def: string }> = {
  refrigerators: { key: 'home.extras.refrigerators', def: 'Refrigerators' },
  stoves:        { key: 'home.extras.stoves',        def: 'Stoves' },
  dishWasher:    { key: 'home.extras.dish_washer',   def: 'Dish Washer' },
  microwave:     { key: 'home.extras.microwave',     def: 'Microwave' },
};

const TIMELINE_ROW_HEIGHT = 52;
const TIMELINE_GAP = 8;
const CIRCLE_SIZE = 22;

/* ─────────────── Apple-inspired primitives ─────────────── */

const LABEL_STYLE = {
  fontSize: 11,
  fontWeight: '600' as const,
  letterSpacing: 0.5,
  textTransform: 'uppercase' as const,
};

const VALUE_STYLE = {
  fontSize: 15,
  fontWeight: '600' as const,
  letterSpacing: -0.1,
};

const HAIRLINE = '#E5E5EA';
const MUTED_LABEL = '#8E8E93';
const GROUPED_BG = '#F2F2F7';

/* ─────────────── Animation helpers ─────────────── */

function usePulse(active: boolean) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { anim.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(anim, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, anim]);

  return {
    borderColor:     anim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(217,119,6,0.25)', 'rgba(217,119,6,0.85)'] }),
    backgroundColor: anim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(217,119,6,0.00)', 'rgba(217,119,6,0.10)'] }),
    dotOpacity:      anim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    dotScale:        anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] }),
  };
}

const AmendableValue: React.FC<{
  amended: boolean; value: number | string; oldValue?: number | string;
  oldLabel?: string; align?: 'left' | 'right';
}> = ({ amended, value, oldValue, oldLabel, align = 'left' }) => {
  const pulse = usePulse(amended);
  const showHint = amended && oldValue !== undefined && String(oldValue) !== String(value);
  const alignItems = align === 'right' ? 'flex-end' : 'flex-start';
  const textAlign: 'left' | 'right' = align === 'right' ? 'right' : 'left';
  return (
    <Animated.View
      style={{
        borderRadius: 10,
        borderWidth: amended ? 1.5 : 0,
        borderColor: amended ? pulse.borderColor : 'transparent',
        backgroundColor: amended ? pulse.backgroundColor : 'transparent',
        paddingHorizontal: amended ? 10 : 0,
        paddingVertical: amended ? 4 : 0,
        alignSelf: alignItems,
        alignItems,
      }}>
      <Text style={{ ...VALUE_STYLE, color: amended ? '#D97706' : '#1C1C1E', textAlign }}>
        {value}
      </Text>
      {showHint && (
        <Text style={{ fontSize: 11, color: MUTED_LABEL, textDecorationLine: 'line-through', marginTop: 2, textAlign }}>
          {oldLabel ?? 'was'} {oldValue}
        </Text>
      )}
      {amended && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: -3, right: -3, width: 8, height: 8, borderRadius: 4,
            backgroundColor: '#D97706', opacity: pulse.dotOpacity,
            transform: [{ scale: pulse.dotScale }],
          }}
        />
      )}
    </Animated.View>
  );
};

/* ─────────────── Timeline ─────────────── */

const TIMELINE_STEPS = [
  { id: 1, labelKey: 'home.timeline.address' },
  { id: 2, labelKey: 'home.timeline.service' },
  { id: 3, labelKey: 'home.timeline.schedule' },
] as const;

const TimelineNode: React.FC<{
  step: { id: number; labelKey: string };
  completed: boolean; isActive: boolean; connectorFilled: boolean; isLast: boolean;
}> = ({ step, completed, isActive, connectorFilled, isLast }) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const fillAnim = useRef(new Animated.Value(completed ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: completed ? 1 : 0, duration: 320,
      easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start();
  }, [completed, fillAnim]);
  const circleBg = fillAnim.interpolate({
    inputRange: [0, 1], outputRange: [GROUPED_BG, colors.success],
  });
  const numberOpacity = fillAnim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 0, 0] });
  const connectorHeight = TIMELINE_ROW_HEIGHT - CIRCLE_SIZE + TIMELINE_GAP;
  const showActiveRing = isActive && !completed;
  return (
    <>
      <Animated.View
        style={{
          width: CIRCLE_SIZE, height: CIRCLE_SIZE, borderRadius: CIRCLE_SIZE / 2,
          alignItems: 'center', justifyContent: 'center', backgroundColor: circleBg,
          borderWidth: showActiveRing ? 1.5 : 0,
          borderColor: showActiveRing ? colors.success : 'transparent',
        }}>
        <Animated.Text
          style={{
            position: 'absolute', fontSize: 10, fontWeight: '700',
            color: showActiveRing ? colors.textPrimary : MUTED_LABEL, opacity: numberOpacity,
          }}>
          {step.id}
        </Animated.Text>
        <Animated.View style={{ position: 'absolute', opacity: fillAnim }}>
          <Feather name="check" size={12} color="#FFFFFF" />
        </Animated.View>
      </Animated.View>
      {!isLast && (
        <View
          style={{
            width: 1.5, height: connectorHeight, borderRadius: 1,
            backgroundColor: connectorFilled ? colors.success : HAIRLINE,
          }}
        />
      )}
    </>
  );
};

const VerticalTimeline: React.FC<{ currentStep: number }> = ({ currentStep }) => (
  <View style={{ width: CIRCLE_SIZE, alignItems: 'center', paddingTop: (TIMELINE_ROW_HEIGHT - CIRCLE_SIZE) / 2 }}>
    {TIMELINE_STEPS.map((step, index) => (
      <TimelineNode
        key={step.id}
        step={step}
        completed={step.id < currentStep}
        isActive={step.id === currentStep}
        connectorFilled={step.id < currentStep}
        isLast={index === TIMELINE_STEPS.length - 1}
      />
    ))}
  </View>
);

/* ─────────────── Trigger rows ─────────────── */

const SearchTriggerRow: React.FC<{
  value?: string; placeholder: string; onPress: () => void; onClear?: () => void;
}> = ({ value, placeholder, onPress, onClear }) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const isFilled = !!value;
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (isFilled) { blink.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isFilled, blink]);
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 10,
        height: TIMELINE_ROW_HEIGHT, paddingHorizontal: 14,
        backgroundColor: colors.surface,
      }}>
      <Pressable onPress={onPress} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 28, height: 28, borderRadius: 14,
            backgroundColor: isFilled ? colors.primary : GROUPED_BG,
            alignItems: 'center', justifyContent: 'center',
          }}>
          <Feather name="search" size={14} color={isFilled ? '#FFFFFF' : MUTED_LABEL} />
        </View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
          {isFilled ? (
            <Text numberOfLines={1} style={{ ...VALUE_STYLE, color: colors.textPrimary, flex: 1 }}>{value}</Text>
          ) : (
            <>
              <Animated.View style={{ width: 2, height: 14, backgroundColor: colors.primary, marginRight: 5, borderRadius: 1, opacity: blink }} />
              <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '500', color: MUTED_LABEL, flex: 1 }}>{placeholder}</Text>
            </>
          )}
        </View>
      </Pressable>
      {isFilled && onClear ? (
        <Pressable
          onPress={onClear} hitSlop={10}
          style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: GROUPED_BG }}>
          <Feather name="x" size={12} color={MUTED_LABEL} />
        </Pressable>
      ) : (
        <Feather name="edit-2" size={13} color={MUTED_LABEL} />
      )}
    </View>
  );
};

const TriggerRow: React.FC<{
  icon: any; label: string; value?: string; placeholder: string;
  touched: boolean; onPress: () => void; onClear?: () => void;
  disabled?: boolean; highlight?: boolean; alwaysShowValue?: boolean;
}> = ({ icon, label, value, placeholder, touched, onPress, onClear, disabled, highlight, alwaysShowValue }) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const effectiveTouched = alwaysShowValue ? true : touched;
  const displayValue = effectiveTouched && value ? value : undefined;
  const showFilled = effectiveTouched && !!value;
  const isHighlighted = highlight && touched;
  const canClear = showFilled && !!onClear && !disabled && !alwaysShowValue;
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 10,
        height: TIMELINE_ROW_HEIGHT, paddingHorizontal: 14,
        backgroundColor: colors.surface,
        opacity: disabled ? 0.5 : 1,
      }}>
      <Pressable onPress={disabled ? undefined : onPress} disabled={disabled} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 28, height: 28, borderRadius: 14,
            backgroundColor: showFilled || isHighlighted ? colors.primary : GROUPED_BG,
            alignItems: 'center', justifyContent: 'center',
          }}>
          <Feather name={icon} size={14} color={showFilled || isHighlighted ? '#FFFFFF' : MUTED_LABEL} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 1 }}>{label}</Text>
          <Text numberOfLines={1} style={{ ...VALUE_STYLE, color: showFilled ? colors.textPrimary : MUTED_LABEL }}>{displayValue || placeholder}</Text>
        </View>
      </Pressable>
      {!disabled && (canClear ? (
        <Pressable
          onPress={onClear} hitSlop={10}
          style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: GROUPED_BG }}>
          <Feather name="x" size={12} color={MUTED_LABEL} />
        </Pressable>
      ) : (
        <Feather name="chevron-right" size={16} color="#C7C7CC" />
      ))}
    </View>
  );
};

const RotatingHourglass: React.FC<{ color: string; size?: number }> = ({ color, size = 28 }) => {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Image
        source={require('../../../../assets/hr-glass.png')}
        style={{ width: 40, height: 40, borderRadius: 100 }}
        contentFit="contain"
        onError={() => {}}
      />
    </Animated.View>
  );
};

/* ─────────────── Tracking banner ─────────────── */

const TrackingBanner: React.FC<{
  cleanerFirstName?: string | null;
  distanceKm: number | null;
  etaMin: number | null;
  etaSec: number | null;
  trackingStale: boolean;
}> = ({ cleanerFirstName, distanceKm, etaMin, etaSec, trackingStale }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors } = theme;

  const etaLabel = (() => {
    if (etaMin == null) return null;
    const min = Math.max(0, Math.floor(etaMin));
    const sec = Math.max(0, Math.floor(etaSec ?? 0));
    const hours = Math.floor(min / 60);
    const remainingMin = min % 60;
    if (hours > 0) return `${hours} hr ${remainingMin} min`;
    if (min >= 1) return sec > 0 ? `${min} min ${sec} sec` : `${min} min`;
    return `${sec} sec`;
  })();

  const hasEta = distanceKm != null;

  return (
    <View style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
        {!hasEta ? (
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.primary, letterSpacing: -0.2 }}>
            {cleanerFirstName
              ? t('home.tracking.locating_cleaner_named', {
                  name: cleanerFirstName,
                  defaultValue: 'Locating {{name}}…',
                })
              : t('home.tracking.locating_cleaner', {
                  defaultValue: 'Locating your cleaner…',
                })}
          </Text>
        ) : (
          <>
            {etaLabel && (
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.primary, letterSpacing: -0.3 }}>{etaLabel}</Text>
            )}
            {etaLabel && (
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#C7C7CC' }} />
            )}
            <Text style={{ fontSize: 17, fontWeight: '700', color: colors.primary, letterSpacing: -0.3 }}>
              {formatDistance(distanceKm)}
            </Text>
          </>
        )}
      </View>

      {trackingStale && hasEta && (
        <Text style={{ fontSize: 11, color: MUTED_LABEL, textAlign: 'center', marginTop: 4 }}>
          {t('home.tracking.position_updating', { defaultValue: 'Updating position…' })}
        </Text>
      )}
    </View>
  );
};

/* ─────────────── Props ─────────────── */

export interface AmendDiff {
  serviceChanged: boolean;
  roomKeys: Set<keyof CleanRooms>;
  extraKeys: Set<keyof CleanExtras>;
  roomOldValues: Partial<Record<keyof CleanRooms, number>>;
  extraOldValues: Partial<Record<keyof CleanExtras, number>>;
  priceOldValue: number;
}

export interface HomeSheetProps {
  picked: { label: string; lat: number; lng: number; state_id?: number | null } | null;
  cleanType?: CleanType;
  /**
   * Deprecated / UI-only. The Service row is always shown when `cleanType`
   * is set (see `touched={true}` below). Kept optional so older call sites
   * that still pass it keep compiling.
   */
  serviceTouched?: boolean;
  rooms: CleanRooms;
  extras: CleanExtras;
  frequency: FrequencyValue;
  date: Date | null;
  time: TimeValue;
  frequencyId?: number;
  notes: string;

  completingLoading: boolean;
  reportingLoading: boolean;
  cancellingLoading: boolean;

  estimate: number;
  estimateLoading: boolean;
  estimateError: string | null;
  estimateCurrency: string;
  originalAmount: number;
  discountedAmount: number;
  savedAmount: number;
  promo: AppliedPromo | null;

  taxRate?: number | null;
  subtotal?: number;

  currentStep: number;
  isSearching: boolean;
  isMatched: boolean;
  showAmendView: boolean;
  timeLeft: number;
  amendTimeLeft: number;
  cleanData: any;
  activeCleaner: any;
  amend: any;
  amendDiff: AmendDiff | null;
  unreadChatCount: number;

  distanceKm: number | null;
  etaMin: number | null;
  etaSec: number | null;
  trackingStale: boolean;

  sheetIndex: number;
  onSheetScroll: (e: any) => void;
  onContentLayout: (e: any) => void;

  onOpenAddress: () => void;
  onClearAddress: () => void;
  onOpenService: () => void;
  onClearService: () => void;
  onOpenSchedule: () => void;
  onClearFrequency: () => void;
  onBook: () => void;
  onCancelSearch: () => void;
  onOpenMaps: () => void;
  onOpenChat: () => void;
  onCompleteCleaning: () => void;
  onAcceptAmend: () => void;
  onDeclineAmend: () => void;
  onReportIssue: () => void;
  onCancelClean: () => void;

  onApplyPromo: (p: AppliedPromo) => void;
  onRemovePromo: () => void;
  onValidatePromo: (code: string) => Promise<AppliedPromo | null>;

  swipeDisabled: boolean;
  swipeDisabledHint?: string;
}

/* ─────────────── Status helpers ─────────────── */

const cleanerStatusLabel = (
  status: number,
  t: (k: string, o?: any) => string,
): string => {
  switch (status) {
    case 1: return t('home.matched.accepted', { defaultValue: 'Accepted' });
    case 2: return t('home.matched.on_the_way', { defaultValue: 'On the way' });
    case 3: return t('home.matched.arrived', { defaultValue: 'Arrived' });
    case 4: return t('home.matched.cleaning_in_progress', { defaultValue: 'Cleaning in progress' });
    case 5: return t('home.matched.cancelled', { defaultValue: 'Cancelled' });
    case 7: return t('home.matched.completed', { defaultValue: 'Completed' });
    case 10: return t('home.matched.ended', { defaultValue: 'Ended' });
    default: return t('home.matched.matched', { defaultValue: 'Matched' });
  }
};

const useElapsedTimer = (
  startTime: string | null | undefined,
  enabled: boolean,
): string => {
  const [display, setDisplay] = useState('00:00:00');
  useEffect(() => {
    if (!enabled || !startTime) { setDisplay('00:00:00'); return; }
    const start = new Date(startTime).getTime();
    if (!Number.isFinite(start)) { setDisplay('00:00:00'); return; }
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - start);
      const total = Math.floor(elapsed / 1000);
      const hr = Math.floor(total / 3600);
      const min = Math.floor((total % 3600) / 60);
      const sec = total % 60;
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      setDisplay(`${pad(hr)}:${pad(min)}:${pad(sec)}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startTime, enabled]);
  return display;
};

const useCountdown = (
  startTime: string | null | undefined,
  durationMinutes: number,
  enabled: boolean,
): string => {
  const [display, setDisplay] = useState(() => {
    const m = durationMinutes;
    return `${String(m).padStart(2, '0')}:00`;
  });
  useEffect(() => {
    if (!enabled || !startTime) return;
    const start = new Date(startTime).getTime();
    if (!Number.isFinite(start)) return;
    const limitMs = durationMinutes * 60 * 1000;
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - start);
      const remaining = Math.max(0, limitMs - elapsed);
      const total = Math.ceil(remaining / 1000);
      const m = Math.floor(total / 60);
      const s = total % 60;
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      setDisplay(`${pad(m)}:${pad(s)}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startTime, durationMinutes, enabled]);
  return display;
};

/* ─────────────── Main sheet ─────────────── */

export const HomeSheet: React.FC<HomeSheetProps> = (p) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currencyLabel =
    p.amend?.country?.currency ??
    p.cleanData?.country?.currency ??
    p.estimateCurrency ??
    'CAD $';

  const now = new Date();
  const formattedDate = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const formattedTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const cleanerStatus = Number(p.cleanData?.clean_cleaners_status ?? 0);

  const arrivedAt = p.cleanData?.clean_cleaners_status_time?.t3 ?? null;
  const walkThroughStart = p.cleanData?.images_time?.start ?? null;
  const workStart = p.cleanData?.clean_cleaners_status_time?.t4 ?? null;

  const showArrivedCountdown =
    p.isMatched && cleanerStatus === 3 && !walkThroughStart && !!arrivedAt;
  const showWalkThroughTimer =
    p.isMatched && cleanerStatus === 3 && !!walkThroughStart;
  const showWorkTimer =
    p.isMatched && cleanerStatus === 4 && !!workStart;

  const isWalkThrough = p.isMatched && cleanerStatus === 3 && !!walkThroughStart;

  const arrivedCountdown = useCountdown(arrivedAt, 5, showArrivedCountdown);
  const walkThroughElapsed = useElapsedTimer(walkThroughStart, showWalkThroughTimer);
  const workElapsed = useElapsedTimer(workStart, showWorkTimer);

  const amendStatus = Number(
    p.cleanData?.clean_amend?.status ??
      p.cleanData?.clean_amend_oldest?.status ??
      p.amend?.status ??
      NaN,
  );
  const showAmendAccepted = p.isMatched && amendStatus === 1;
  const showAmendRejected = p.isMatched && amendStatus === 2;

  const showCancelInMatched =
    p.isMatched && (cleanerStatus === 1 || cleanerStatus === 2 || cleanerStatus === 3);

  // ── Form gating ─────────────────────────────────────────────────────────
  // Price + promo + swipe light up as soon as:
  //   1. An address has been picked.
  //   2. A service is chosen (`cleanType` set).
  //   3. At least one room counter > 0.
  //   4. Schedule step is reached (currentStep >= 3).
  const hasAddress = !!p.picked;
  const hasService = !!p.cleanType;
  // The user chose a service iff cleanType exists. `serviceTouched` was
  // only used to hide auto-filled defaults; since cleanType now starts
  // undefined and is only set by a real user selection, gating on it
  // here would permanently keep pricing disabled. So: just hasService.
  const serviceSelectedByUser = hasService;
  const totalRooms = Object.values(p.rooms).reduce(
    (sum, v) => sum + (Number(v) || 0),
    0,
  );
  const hasRooms = totalRooms > 0;
  const scheduleReached = p.currentStep >= 3;
  const readyForPricing =
    hasAddress && serviceSelectedByUser && hasRooms && scheduleReached;

  // Prompt text shown under the trigger rows to guide the user to next step.
  const promptText = !hasAddress
    ? t('home.form.prompt_address', {
        defaultValue: 'Start by entering the address to clean.',
      })
    : !serviceSelectedByUser
    ? t('home.form.prompt_service', {
        defaultValue:
          'Tap "Choose service" to pick a cleaning type and see pricing.',
      })
    : !hasRooms
    ? t('home.form.prompt_rooms', {
        defaultValue:
          'Select how many rooms you need cleaned to see pricing.',
      })
    : !scheduleReached
    ? t('home.form.prompt_schedule', {
        defaultValue:
          'Choose how often you want the cleaning to schedule your service.',
      })
    : null;

  /* ── AMEND ───────────────────────────────────────────── */

  if (p.showAmendView) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 320 }}>
        <View style={{ gap: 24 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', marginTop: 8, letterSpacing: -0.4 }}>
            {t('home.amend.title', { defaultValue: 'Clean Amend Request' })}
          </Text>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4 }}>{t('home.amend.amended_by', { defaultValue: 'Amended by' })}</Text>
              <Text style={{ ...VALUE_STYLE, color: colors.textPrimary }}>
                {p.amend?.cleaner?.first_name ?? p.amend?.user?.first_name ?? t('home.amend.cleaner_fallback', { defaultValue: 'Cleaner' })}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4 }}>{t('home.amend.countdown', { defaultValue: 'Count down:' })}</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#D97706', letterSpacing: -0.3 }}>
                00:{String(p.amendTimeLeft).padStart(2, '0')}
              </Text>
            </View>
          </View>

          <View>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4 }}>{t('home.amend.location_label', { defaultValue: 'Cleaning location address' })}</Text>
            <Text style={{ ...VALUE_STYLE, color: colors.textPrimary, lineHeight: 20 }}>
              {p.amend?.location ?? p.picked?.label ?? '—'}
            </Text>
            <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 4 }}>{t('home.amend.today_at', { time: formattedTime, defaultValue: 'Today at {{time}}' })}</Text>
          </View>

          <View style={{ backgroundColor: '#FFF7E0', borderRadius: 12, padding: 12 }}>
            <Text style={{ fontSize: 13, color: '#92400E', fontWeight: '500', lineHeight: 19 }}>
              {t('home.amend.auto_accept_notice', { defaultValue: 'After one minute without a response, the request will be automatically accepted.' })}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button label={t('home.amend.accept', { defaultValue: 'Accept' })} onPress={p.onAcceptAmend}
              style={{ flex: 1, height: 48, backgroundColor: '#34C759', borderRadius: 12 }} />
            <Button label={t('home.amend.decline', { defaultValue: 'Decline' })} onPress={p.onDeclineAmend}
              style={{ flex: 1, height: 48, backgroundColor: '#FF3B30', borderRadius: 12 }} />
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>{t('home.amend.type_of_cleaning', { defaultValue: 'Type of Cleaning' })}</Text>
              <AmendableValue
                amended={!!p.amendDiff?.serviceChanged}
                value={p.amend?.clean_type?.name ?? p.cleanData?.clean_type?.name ?? '—'}
                oldValue={p.cleanData?.clean_type?.name}
                oldLabel={t('home.amend.was', { defaultValue: 'was' })}
                align="left"
              />
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6, textAlign: 'right' }}>{t('home.amend.price_inclusive', { defaultValue: 'Price (Tax inclusive)' })}</Text>
              <AmendableValue
                amended={!!p.amendDiff && p.amendDiff.priceOldValue !== Number(p.amend?.amount_total ?? p.amend?.amount ?? 0)}
                value={formatMoney(Number(p.amend?.amount_total ?? p.amend?.amount ?? p.cleanData?.amount_total ?? p.cleanData?.amount ?? p.estimate), currencyLabel)}
                oldValue={formatMoney(p.amendDiff?.priceOldValue ?? 0, currencyLabel)}
                oldLabel={t('home.amend.was', { defaultValue: 'was' })}
                align="right"
              />
            </View>
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {(Object.keys(ROOM_LABEL_KEYS) as (keyof CleanRooms)[]).map((key, index) => {
              const API: Record<keyof CleanRooms, string> = {
                bedrooms: 'bedrooms', washrooms: 'washrooms', kitchens: 'kitchens',
                otherRooms: 'otherrooms', livingRooms: 'livingrooms', diningRooms: 'dinningrooms',
                laundryRooms: 'laundryrooms', officeRooms: 'officerooms',
              };
              const apiKey = API[key];
              const fromAmend = p.amend?.[apiKey];
              const newVal = fromAmend != null ? Number(fromAmend) : Number(p.cleanData?.[apiKey] ?? p.rooms[key] ?? 0);
              const oldVal = p.amendDiff?.roomOldValues[key];
              const isRightColumn = index % 2 !== 0;
              const label = ROOM_LABEL_KEYS[key];
              return (
                <View key={key} style={{ width: '48%', marginBottom: 16, alignItems: isRightColumn ? 'flex-end' : 'flex-start' }}>
                  <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6, textAlign: isRightColumn ? 'right' : 'left' }}>
                    {t(label.key, { defaultValue: label.def })}
                  </Text>
                  <AmendableValue amended={p.amendDiff?.roomKeys.has(key) ?? false} value={newVal} oldValue={oldVal}
                    oldLabel={t('home.amend.was', { defaultValue: 'was' })} align={isRightColumn ? 'right' : 'left'} />
                </View>
              );
            })}
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View>
            <Text style={{ fontSize: 15, fontWeight: '700', marginBottom: 12, color: colors.textPrimary, letterSpacing: -0.1 }}>{t('home.extras.title', { defaultValue: 'Extras' })}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {(Object.keys(EXTRA_LABEL_KEYS) as (keyof CleanExtras)[]).map((key, index) => {
                const API: Record<keyof CleanExtras, string> = {
                  refrigerators: 'refridgerator', stoves: 'stove', dishWasher: 'dish_washer', microwave: 'microwave',
                };
                const apiKey = API[key];
                const fromAmend = p.amend?.extras?.[apiKey];
                const newVal = fromAmend != null ? Number(fromAmend) : Number(p.cleanData?.extras?.[apiKey] ?? p.extras[key] ?? 0);
                const oldVal = p.amendDiff?.extraOldValues[key];
                const isRightColumn = index % 2 !== 0;
                const label = EXTRA_LABEL_KEYS[key];
                return (
                  <View key={key} style={{ width: '48%', marginBottom: 16, alignItems: isRightColumn ? 'flex-end' : 'flex-start' }}>
                    <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6, textAlign: isRightColumn ? 'right' : 'left' }}>
                      {t(label.key, { defaultValue: label.def })}
                    </Text>
                    <AmendableValue amended={p.amendDiff?.extraKeys.has(key) ?? false} value={newVal} oldValue={oldVal}
                      oldLabel={t('home.amend.was', { defaultValue: 'was' })} align={isRightColumn ? 'right' : 'left'} />
                  </View>
                );
              })}
            </View>
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>{t('home.amend.notes', { defaultValue: 'Notes' })}</Text>
            <Text style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 20 }}>{p.amend?.notes ?? t('home.amend.none', { defaultValue: 'None' })}</Text>
          </View>

          <View style={{ flexDirection: 'column', gap: 12, marginTop: 8 }}>
            <Button
              label={t('home.amend.complete_cleaning', { defaultValue: 'Complete Cleaning' })}
              onPress={p.onCompleteCleaning}
              loading={p.completingLoading}
              disabled={p.completingLoading || p.reportingLoading}
              style={{ width: '100%', height: 50, backgroundColor: '#34C759', borderRadius: 12 }}
            />
            <Pressable
              onPress={p.onReportIssue}
              disabled={p.completingLoading || p.reportingLoading}
              style={{
                width: '100%',
                height: 50,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 12,
                backgroundColor: '#FF9500',
                opacity: p.completingLoading || p.reportingLoading ? 0.7 : 1,
              }}>
              {p.reportingLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF', letterSpacing: -0.1 }}>
                  {t('home.amend.report_issue', { defaultValue: 'Report an Issue' })}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={{ height: 60 }} />
        </View>
      </ScrollView>
    );
  }

  /* ── MATCHED ─────────────────────────────────────────── */

  if (p.isMatched) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 320 }}>
        <View style={{ gap: 20 }}>
          {/* Status pill */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
            <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600', letterSpacing: -0.1 }}>
              {isWalkThrough
                ? t('home.matched.walk_through_in_progress', { defaultValue: 'Walk-through in progress' })
                : cleanerStatusLabel(cleanerStatus, t)}
            </Text>
          </View>

          {/* Distance + ETA banner */}
          {(cleanerStatus === 1 || cleanerStatus === 2) && (
            <TrackingBanner
              cleanerFirstName={p.activeCleaner?.user?.first_name ?? null}
              distanceKm={p.distanceKm}
              etaMin={p.etaMin}
              etaSec={p.etaSec}
              trackingStale={p.trackingStale}
            />
          )}

          {/* Current status message */}
          <View style={{ backgroundColor: GROUPED_BG, padding: 16, borderRadius: 14 }}>
            <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
              <Text style={{ fontWeight: '600', color: colors.textPrimary,fontFamily:'poppins-bold' }}>{t('home.matched.current_status', { defaultValue: 'Current Status:' })}</Text>{' '}
              {cleanerStatus === 1 || cleanerStatus === 2
                ? t('home.matched.accepted_message', {
                    name: p.activeCleaner?.user?.first_name ?? t('home.matched.a_cleaner', { defaultValue: 'a cleaner' }),
                    defaultValue: 'Congratulations, your cleaning request has been accepted by {{name}}.',
                  })
                : isWalkThrough
                ? t('home.matched.walk_through_message', {
                    name: p.activeCleaner?.user?.first_name ?? t('home.matched.a_cleaner', { defaultValue: 'a cleaner' }),
                    defaultValue: '{{name}} is doing a walk-through of your home before starting.',
                  })
                : cleanerStatus === 3
                ? t('home.matched.arrived_message', {
                    name: p.activeCleaner?.user?.first_name ?? t('home.matched.a_cleaner', { defaultValue: 'a cleaner' }),
                    defaultValue: '{{name}} has arrived at your location.',
                  })
                : cleanerStatus === 4
                ? t('home.matched.cleaning_in_progress_message', {
                    defaultValue: 'Cleaning is in progress. You can chat with your cleaner if needed.',
                  })
                : t('home.matched.matched_message', { defaultValue: 'Your cleaner is assigned.' })}
            </Text>

            {showArrivedCountdown && (
              <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 8 }}>
                {t('cleanDetails.arrived_timer_label', { defaultValue: 'Arrived timer:' })}{' '}
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{arrivedCountdown}</Text>
              </Text>
            )}
            {showWalkThroughTimer && (
              <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 8 }}>
                {t('cleanDetails.walk_through_timer', { defaultValue: 'Walk-through timer:' })}{' '}
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{walkThroughElapsed}</Text>
              </Text>
            )}
            {showWorkTimer && (
              <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 8 }}>
                {t('cleanDetails.work_timer', { defaultValue: 'Work timer:' })}{' '}
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{workElapsed}</Text>
              </Text>
            )}
          </View>

          {showAmendAccepted && (
            <View style={{ backgroundColor: '#D1F2DD', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#1B5E34' }}>
                {t('cleanerDashboard.amend_accepted', { defaultValue: 'Amendment accepted.' })}
              </Text>
            </View>
          )}
          {showAmendRejected && (
            <View style={{ backgroundColor: '#FDE0DF', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#8A1C1C' }}>
                {t('cleanerDashboard.amend_rejected', { defaultValue: 'Amendment rejected.' })}
              </Text>
            </View>
          )}

          {/* Cleaner card */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 }}>
            <Avatar
              name={p.activeCleaner?.user?.first_name ?? t('home.matched.cleaner_fallback', { defaultValue: 'Cleaner' })}
              uri={p.activeCleaner?.user?.avatar}
              size={52}
            />
            <View>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4 }}>
                {t('home.matched.your_cleaner', { defaultValue: 'Your Cleaner' })}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textPrimary, marginBottom: 2, letterSpacing: -0.3 }}>
                {p.activeCleaner?.user?.first_name ?? t('home.matched.cleaner_fallback', { defaultValue: 'Cleaner' })}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <MaterialCommunityIcons key={i} name="star" size={12} color="#FF9500" />
                ))}
                <Text style={{ fontSize: 13, color: MUTED_LABEL, marginLeft: 4, fontWeight: '600' }}>
                  {p.activeCleaner?.user?.rating ?? 5}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {cleanerStatus >= 1 && (
          <Pressable
            onPress={p.onOpenChat}
            style={{
              height: 48, backgroundColor: colors.primary, borderRadius: 12,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
              marginTop: 20,
            }}>
            <Feather name="message-circle" size={16} color="#FFFFFF" />
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF', letterSpacing: -0.1 }}>
              {t('home.matched.chat', { defaultValue: 'Chat' })}
            </Text>
            {p.unreadChatCount > 0 && (
              <View style={{
                backgroundColor: '#FFFFFF', minWidth: 20, height: 20, borderRadius: 10,
                alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
              }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                  {p.unreadChatCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}

        <View style={{ height: 1, backgroundColor: HAIRLINE, marginVertical: 20 }} />

        <View style={{ gap: 6 }}>
          <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL }}>
            {t('home.matched.address_label', { defaultValue: 'Cleaning location address' })}
          </Text>
          <Pressable onPress={p.onOpenMaps}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textPrimary, textDecorationLine: 'underline', lineHeight: 21 }}>
              {p.cleanData?.location ?? p.picked?.label ?? '—'}
            </Text>
          </Pressable>
          <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 2 }}>
            {t('home.matched.date_at', { date: formattedDate, time: formattedTime, defaultValue: '{{date}} at {{time}}' })}
          </Text>
        </View>

        <View style={{ height: 1, backgroundColor: HAIRLINE, marginVertical: 20 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>
              {t('home.matched.type_of_cleaning', { defaultValue: 'Type of Cleaning' })}
            </Text>
            <Text style={{ ...VALUE_STYLE, color: colors.textPrimary }}>
              {p.cleanData?.clean_type?.name ?? p.cleanType?.name ?? '—'}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6, textAlign: 'right' }}>
              {t('home.matched.price_inclusive', { defaultValue: 'Price (Tax inclusive):' })}
            </Text>
            <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textPrimary, textAlign: 'right', letterSpacing: -0.3 }}>
              {formatMoney(
                Number(
                  (p.cleanData?.clean_amend?.status === 1
                    ? p.cleanData.clean_amend.amount_total ?? p.cleanData.clean_amend.amount
                    : null) ??
                  p.cleanData?.amount_total ??
                  p.cleanData?.amount ??
                  p.estimate,
                ),
                currencyLabel,
              )}
            </Text>
          </View>
        </View>

        <View style={{ height: 1, backgroundColor: HAIRLINE, marginVertical: 20 }} />

        <RoomDetailsGrid cleanData={p.cleanData} rooms={p.rooms} extras={p.extras} t={t} />

        <View style={{ height: 1, backgroundColor: HAIRLINE, marginVertical: 20 }} />

        <View>
          <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>{t('home.matched.notes', { defaultValue: 'Notes' })}</Text>
          <Text style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 20 }}>
            {p.cleanData?.notes || p.notes || t('home.matched.none', { defaultValue: 'None' })}
          </Text>
        </View>

        {cleanerStatus === 4 ? (
          <View style={{ flexDirection: 'column', gap: 12, marginTop: 24 }}>
            <Button
              label={t('home.matched.complete_cleaning', { defaultValue: 'Complete Cleaning' })}
              onPress={p.onCompleteCleaning}
              loading={p.completingLoading}
              disabled={p.completingLoading || p.reportingLoading}
              style={{ width: '100%', height: 50, backgroundColor: '#34C759', borderRadius: 12 }}
            />
            <Pressable
              onPress={p.onReportIssue}
              disabled={p.completingLoading || p.reportingLoading}
              style={{
                width: '100%',
                height: 50,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 12,
                backgroundColor: '#FF9500',
                opacity: p.completingLoading || p.reportingLoading ? 0.7 : 1,
              }}>
              {p.reportingLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF', letterSpacing: -0.1 }}>
                  {t('home.amend.report_issue', { defaultValue: 'Report an Issue' })}
                </Text>
              )}
            </Pressable>
          </View>
        ) : showCancelInMatched ? (
          <Button
            label={t('common.cancel', { defaultValue: 'Cancel' })}
            onPress={p.onCancelClean}
            loading={p.cancellingLoading}
            disabled={p.cancellingLoading}
            style={{ height: 50, backgroundColor: '#FF3B30', borderRadius: 12, marginTop: 24 }}
          />
        ) : null}

        <View style={{ height: 40 }} />
      </ScrollView>
    );
  }

  /* ── SEARCHING ───────────────────────────────────────── */

  if (p.isSearching) {
    const needed = Number(p.cleanData?.cleaners ?? 1);
    const found =
      p.cleanData?.clean_cleaners?.filter((c: any) =>
        [1, 3, 4, 7, 10, 11].includes(Number(c?.status)),
      ).length ?? 0;
    const stillNeeded = Math.max(0, needed - found);

    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 320 }}>
        <View style={{ gap: 24 }}>
          <View style={{ backgroundColor: GROUPED_BG, padding: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 8, lineHeight: 20 }}>
                <Text style={{ fontWeight: '600', color: colors.textPrimary,fontFamily:'poppins-bold'  }}>
                  {t('home.searching.current_status', { defaultValue: 'Current Status:' })}
                </Text>{' '}
                {t('home.searching.looking_for_cleaner', { defaultValue: "We're looking for an available cleaner" })}
              </Text>
              <Text style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 20 }}>
                {t('home.searching.time_remaining', { defaultValue: 'Time Remaining to stop search:' })}{' '}
                <Text style={{ fontWeight: '700', letterSpacing: -0.2 }}>{formatTime(p.timeLeft)}</Text>
              </Text>
            </View>
            <RotatingHourglass color={colors.primary} size={28} />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL }}>
              {t('home.searching.address_label', { defaultValue: 'Cleaning location address' })}
            </Text>
            <Text style={{ ...VALUE_STYLE, color: colors.textPrimary, lineHeight: 21 }}>
              {p.picked?.label ?? p.cleanData?.location ?? '—'}
            </Text>
            <Text style={{ fontSize: 12, color: MUTED_LABEL, marginTop: 2 }}>
              {t('home.matched.date_at', { date: formattedDate, time: formattedTime, defaultValue: '{{date}} at {{time}}' })}
            </Text>
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>
                {t('home.searching.type_of_cleaning', { defaultValue: 'Type of Cleaning' })}
              </Text>
              <Text style={{ ...VALUE_STYLE, color: colors.textPrimary }}>
                {p.cleanType?.name ?? p.cleanData?.clean_type?.name ?? '—'}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6, textAlign: 'right' }}>
                {t('home.searching.price_inclusive', { defaultValue: 'Price (Tax inclusive):' })}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textPrimary, textAlign: 'right', letterSpacing: -0.3 }}>
                {formatMoney(Number(p.cleanData?.amount_total ?? p.cleanData?.amount ?? p.estimate), currencyLabel)}
              </Text>
            </View>
          </View>

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <RoomDetailsGrid cleanData={p.cleanData} rooms={p.rooms} extras={p.extras} t={t} />

          <View style={{ height: 1, backgroundColor: HAIRLINE }} />

          <View>
            <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 6 }}>{t('home.searching.notes', { defaultValue: 'Notes' })}</Text>
            <Text style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 20 }}>
              {p.cleanData?.notes || p.notes || t('home.searching.none', { defaultValue: 'None' })}
            </Text>
          </View>

          <Button
            label={t('common.cancel', { defaultValue: 'Cancel' })}
            onPress={p.onCancelSearch}
            style={{ height: 50, backgroundColor: '#FF3B30', borderRadius: 12, marginTop: 8 }}
          />
          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    );
  }

  /* ── FORM (default) ──────────────────────────────────── */

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 124 }}
      scrollEnabled={p.sheetIndex > 0}
      onScroll={p.onSheetScroll}
      scrollEventThrottle={16}
      bounces={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator>
      <View onLayout={p.onContentLayout}>
        <View style={{ marginTop: 8, marginBottom: 20 }}>
          <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL }}>
            {t('home.form.book_a_cleaning', { defaultValue: 'Book a cleaning' })}
          </Text>
          <Text style={{ fontSize: 24, marginTop: 4, lineHeight: 30, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.5 }}>
            {t('home.form.what_do_you_need', { defaultValue: 'What do you need?' })}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <VerticalTimeline currentStep={p.currentStep} />
          <View
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderRadius: 14,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: HAIRLINE,
            }}>
            <SearchTriggerRow
              value={p.picked?.label}
              placeholder={t('home.form.enter_address', { defaultValue: 'Enter address' })}
              onPress={p.onOpenAddress}
              onClear={p.onClearAddress}
            />
            <View style={{ height: 1, backgroundColor: HAIRLINE, marginLeft: 52 }} />
            <TriggerRow
              icon="home"
              label={t('home.form.service_label', { defaultValue: 'Service' })}
              value={p.cleanType?.name}
              placeholder={t('home.form.choose_service', { defaultValue: 'Choose service' })}
              // Always show the value as soon as cleanType is set. The row
              // is empty by default (no cleanTypes[0] auto-fill in HomeScreen)
              // so this correctly means "user picked a service".
              touched={true}
              onPress={p.onOpenService}
              onClear={p.onClearService}
            />
            <View style={{ height: 1, backgroundColor: HAIRLINE, marginLeft: 52 }} />
            <TriggerRow
              icon="repeat"
              label={t('home.form.how_often_label', { defaultValue: 'How often?' })}
              value={
                p.frequency.kind === 'one_time'
                  ? t('home.frequency.instant', { defaultValue: 'Instant' })
                  : p.frequency.kind === 'custom'
                  ? t('home.frequency.custom', { defaultValue: 'Custom' })
                  : RECURRING_OPTIONS.find(o => o.key === p.frequency.interval)?.labelDefault ??
                    t('home.frequency.recurring', { defaultValue: 'Recurring' })
              }
              placeholder={t('home.form.choose_frequency', { defaultValue: 'Choose frequency' })}
              touched={true}
              highlight={p.frequency.kind !== 'one_time'}
              onPress={p.onOpenSchedule}
              onClear={p.onClearFrequency}
              alwaysShowValue
            />
          </View>
        </View>

        {/* Prompt text tells the user which step is still missing. Disappears
            once all three gating conditions are true. */}
        {promptText && (
          <View
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 14,
              backgroundColor: GROUPED_BG,
              borderWidth: 1,
              borderColor: HAIRLINE,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                color: colors.textSecondary,
                lineHeight: 19,
                textAlign: 'center',
              }}
            >
              {promptText}
            </Text>
          </View>
        )}

        {/* Promo — always visible, disabled (dim + not interactive) until
            readyForPricing. */}
        <View
          style={{ marginTop: 20 }}
          pointerEvents={readyForPricing ? 'auto' : 'none'}
        >
          <View style={{ opacity: readyForPricing ? 1 : 0.45 }}>
            <PromoCodeBlock
              applied={readyForPricing ? p.promo : null}
              onApply={p.onApplyPromo}
              onRemove={p.onRemovePromo}
              onValidate={p.onValidatePromo}
              originalAmount={readyForPricing ? p.originalAmount : 0}
              discountedAmount={readyForPricing ? p.discountedAmount : 0}
              savedAmount={readyForPricing ? p.savedAmount : 0}
              currency={p.estimateCurrency}
            />
          </View>
        </View>

        {/* Price — always visible; shows 0 until ready. */}
        <View
          style={{ marginTop: 20 }}
          pointerEvents={readyForPricing ? 'auto' : 'none'}
        >
          <View style={{ opacity: readyForPricing ? 1 : 0.45 }}>
            <EstimateCard
              amount={readyForPricing ? p.estimate : 0}
              loading={readyForPricing ? p.estimateLoading : false}
              error={readyForPricing ? p.estimateError : null}
              currency={p.estimateCurrency}
              taxRate={p.taxRate ?? null}
              subtotal={readyForPricing ? p.subtotal : 0}
            />
          </View>
        </View>

        {/* Swipe button — always visible, disabled until ready. */}
        {/* Swipe button — always visible, disabled until ready. */}
        <View style={{ marginTop: 20, opacity: readyForPricing ? 1 : 0.45 }}>
          <SwipeToFind
            label={t('home.swipe_to_find', { defaultValue: 'Swipe to find a cleaner' })}
            onComplete={p.onBook}
            disabled={!readyForPricing || p.swipeDisabled || p?.bookingInFlight}
            disabledHint={
              p?.bookingInFlight
                ? t('home.swipe.booking', { defaultValue: 'Starting your booking…' })
                : !readyForPricing
                ? t('home.form.complete_steps_hint', {
                    defaultValue: 'Complete the steps above to continue.',
                  })
                : p.swipeDisabledHint
            }
          />
        </View>

      </View>
    </ScrollView>
  );
};

/* ─────────────── Helpers used above ─────────────── */

const ROOM_API_MAP: Record<keyof CleanRooms, string> = {
  bedrooms: 'bedrooms', washrooms: 'washrooms', kitchens: 'kitchens',
  otherRooms: 'otherrooms', livingRooms: 'livingrooms', diningRooms: 'dinningrooms',
  laundryRooms: 'laundryrooms', officeRooms: 'officerooms',
};

const EXTRA_API_MAP: Record<keyof CleanExtras, string> = {
  refrigerators: 'refridgerator', stoves: 'stove', dishWasher: 'dish_washer', microwave: 'microwave',
};

const RoomDetailsGrid: React.FC<{
  cleanData: any;
  rooms: CleanRooms;
  extras: CleanExtras;
  t: (key: string, opts?: any) => string;
}> = ({ cleanData, rooms, extras, t }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  const acceptedAmend =
    cleanData?.clean_amend?.status === 1 ? cleanData.clean_amend
    : cleanData?.clean_amend_oldest?.status === 1 ? cleanData.clean_amend_oldest
    : null;

  const roomVal = (key: keyof CleanRooms): number => {
    const apiKey = ROOM_API_MAP[key];
    if (acceptedAmend?.[apiKey] != null) return Number(acceptedAmend[apiKey]);
    const fromClean = cleanData?.[apiKey];
    if (fromClean != null) return Number(fromClean);
    return Number(rooms[key] ?? 0);
  };
  const extraVal = (key: keyof CleanExtras): number => {
    const apiKey = EXTRA_API_MAP[key];
    if (acceptedAmend?.extras?.[apiKey] != null) {
      return Number(acceptedAmend.extras[apiKey]);
    }
    const fromClean = cleanData?.extras?.[apiKey];
    if (fromClean != null) return Number(fromClean);
    return Number(extras[key] ?? 0);
  };

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {(Object.keys(ROOM_LABEL_KEYS) as (keyof CleanRooms)[]).map((key, index) => {
          const isRightColumn = index % 2 !== 0;
          const label = ROOM_LABEL_KEYS[key];
          return (
            <View key={key} style={{ width: '48%', marginBottom: 16, alignItems: isRightColumn ? 'flex-end' : 'flex-start' }}>
              <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4, textAlign: isRightColumn ? 'right' : 'left' }}>
                {t(label.key, { defaultValue: label.def })}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, textAlign: isRightColumn ? 'right' : 'left', letterSpacing: -0.2 }}>
                {roomVal(key)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={{ height: 1, backgroundColor: HAIRLINE, marginVertical: 16 }} />

      <View>
        <Text style={{ fontSize: 15, fontWeight: '700', marginBottom: 12, color: colors.textPrimary, letterSpacing: -0.1 }}>
          {t('home.extras.title', { defaultValue: 'Extras' })}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {(Object.keys(EXTRA_LABEL_KEYS) as (keyof CleanExtras)[]).map((key, index) => {
            const isRightColumn = index % 2 !== 0;
            const label = EXTRA_LABEL_KEYS[key];
            return (
              <View key={key} style={{ width: '48%', marginBottom: 16, alignItems: isRightColumn ? 'flex-end' : 'flex-start' }}>
                <Text style={{ ...LABEL_STYLE, color: MUTED_LABEL, marginBottom: 4, textAlign: isRightColumn ? 'right' : 'left' }}>
                  {t(label.key, { defaultValue: label.def })}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, textAlign: isRightColumn ? 'right' : 'left', letterSpacing: -0.2 }}>
                  {extraVal(key)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </>
  );
};