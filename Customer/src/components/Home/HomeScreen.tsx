// src/components/Home/HomeScreen.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useColorScheme,
  useWindowDimensions,
  BackHandler,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Divider, Input, Card, Avatar } from '../../ui';
import type { MainStackParamList } from '../../navigation/types';
import type { CleanExtras, CleanRooms, CleanType } from '../../domain/models/clean';
import { mockCleanTypes } from '../../domain/mocks/mockActiveClean';
import { mockUser } from '../../domain/mocks/mockUser';

import { BottomSheet, BottomSheetHandle } from '../Shared/BottomSheet';
import AddressModal, { PickedAddress } from './AddressModal';
import RoomCounterGrid from './RoomCounterGrid';
import ExtrasGrid from './ExtrasGrid';
import ScheduleSelector from './ScheduleSelector';
import EstimateCard from './EstimateCard';
import PromoCodeBlock, { AppliedPromo } from './PromoCodeBlock';
import SwipeToFind from './SwipeToFind';
import { TimeValue } from '../../ui/pickers/TimePicker';

// ── Frequency types (previously imported from FrequencySelector) ──
type FrequencyKind = 'one_time' | 'recurring';
type RecurringInterval =
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual';

interface FrequencyValue {
  kind: FrequencyKind;
  interval?: RecurringInterval;
}

const RECURRING_OPTIONS: { key: RecurringInterval; label: string; hint: string }[] = [
  { key: 'weekly', label: 'Every week', hint: 'Weekly' },
  { key: 'biweekly', label: 'Every 2 weeks', hint: 'Bi-weekly' },
  { key: 'monthly', label: 'Every month', hint: 'Monthly' },
  { key: 'quarterly', label: 'Every 3 months', hint: 'Quarterly' },
  { key: 'semiannual', label: 'Every 6 months', hint: 'Semi-annual' },
  { key: 'annual', label: 'Every year', hint: 'Annual' },
];

type Nav = NativeStackNavigationProp<MainStackParamList>;

const SHEET_INNER_TOP_PADDING = 4;
const SHEET_INNER_BOTTOM_PADDING = 24;
const EXTRA_BUFFER = 140;

const MIN_SNAP_PCT = 50;
const MAX_SNAP_PCT = 100;

const GOOGLE_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#746855' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2835' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3d19c' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3948' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#515c6d' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#17263c' }] },
];

const initialRooms: CleanRooms = {
  bedrooms: 1,
  washrooms: 1,
  kitchens: 0,
  otherRooms: 0,
  livingRooms: 0,
  diningRooms: 0,
  laundryRooms: 0,
  officeRooms: 0,
};

const initialExtras: CleanExtras = {
  refrigerators: 0,
  stoves: 0,
  dishWasher: 0,
  microwave: 0,
};

const DEFAULT_REGION = {
  latitude: 43.6489,
  longitude: -79.3816,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

const CLEAN_DESCRIPTIONS: Record<
  string,
  { summary: string; sections: { title: string; body: string }[] }
> = {
  basic: {
    summary: 'Regular maintenance clean. Vacuum, mop, dust, wipe surfaces.',
    sections: [
      { title: 'Washrooms', body: 'Vacuum, mop floors, light clean fixtures.' },
      { title: 'Kitchen', body: 'Vacuum, mop floors, exterior clean cabinets, counters, sink, appliances.' },
      { title: 'Bedrooms', body: 'Vacuum, mop floors, light dusting.' },
      { title: 'Living / dining', body: 'Vacuum, mop floors, light dusting.' },
      { title: 'Laundry room', body: 'Vacuum only, dust.' },
    ],
  },
  deep: {
    summary: 'Intensive clean. Everything in Basic + deep scrubbing, baseboards, air vents.',
    sections: [
      { title: 'Washrooms', body: 'Deep clean fixtures, cabinets inside + out, baseboards, air vents.' },
      { title: 'Kitchen', body: 'Deep clean counters, backsplash, cabinets inside, all appliances inside + out.' },
      { title: 'Bedrooms', body: 'Dust window frames, walls, air vents, baseboards.' },
      { title: 'Living / dining', body: 'Clean wall + baseboard stains.' },
      { title: 'General fixtures', body: 'Doors, ceiling fans, heating boards, power outlets, stairs.' },
    ],
  },
  move: {
    summary: 'Move-in / move-out clean. End-of-lease level detail throughout the home.',
    sections: [
      { title: 'Washrooms', body: 'Deep clean fixtures, cabinets, baseboards, air vents.' },
      { title: 'Kitchen', body: 'Deep clean counters, backsplash, cabinets, fridge + dishwasher exterior.' },
      { title: 'Bedrooms', body: 'Dust window frames, air vents.' },
      { title: 'Living / dining', body: 'Vacuum, mop floors.' },
      { title: 'General fixtures', body: 'Doors, ceiling fans, heating boards, outlets, stairs.' },
    ],
  },
};

interface RecentLocation {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  icon: 'home' | 'briefcase' | 'map-pin';
}

const RECENT_LOCATIONS: RecentLocation[] = [
  { id: 'home', label: 'Home', sublabel: '45 Harbour St', lat: 43.6426, lng: -79.3871, icon: 'home' },
  { id: 'work', label: 'Office', sublabel: '100 King St W', lat: 43.6487, lng: -79.3817, icon: 'briefcase' },
  { id: 'parents', label: "Parents' place", sublabel: '88 Queen St E', lat: 43.6528, lng: -79.3756, icon: 'map-pin' },
];

type SheetKind = 'service' | 'schedule' | null;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const systemScheme = useColorScheme();
  const effectiveTheme = preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';
  const mapUI = isDark ? 'dark' : 'light';

  const { height: SCREEN_H } = useWindowDimensions();

  const sheetRef = useRef<BottomSheetHandle>(null);
  const [sheetIndex, setSheetIndex] = useState(1);

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [picked, setPicked] = useState<PickedAddress | null>(null);

  const [cleanType, setCleanType] = useState<CleanType | undefined>(mockCleanTypes[0]);
  const [rooms, setRooms] = useState<CleanRooms>(initialRooms);
  const [extras, setExtras] = useState<CleanExtras>(initialExtras);
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<TimeValue>(null);
  const [frequencyId, setFrequencyId] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [promo, setPromo] = useState<AppliedPromo | null>(null);

  // Frequency state — now managed here since FrequencySelector is replaced
  const [frequency, setFrequency] = useState<FrequencyValue>({ kind: 'one_time' });

  const [sheetKind, setSheetKind] = useState<SheetKind>(null);
  const [contentHeight, setContentHeight] = useState(420);

  const onContentLayout = useCallback(
    (e: { nativeEvent: { layout: { height: number } } }) => {
      const h = e.nativeEvent.layout.height;
      if (h > 0 && Math.abs(h - contentHeight) > 4) {
        setContentHeight(h);
      }
    },
    [contentHeight],
  );

  const snapPoints = useMemo(() => {
    const maxPx = (MAX_SNAP_PCT / 100) * SCREEN_H;
    const minPx = (MIN_SNAP_PCT / 100) * SCREEN_H;
    const needed =
      contentHeight + SHEET_INNER_TOP_PADDING + SHEET_INNER_BOTTOM_PADDING + EXTRA_BUFFER;
    const fitPx = Math.max(minPx, Math.min(needed, maxPx));
    const pct = (px: number) => `${Math.round((px / SCREEN_H) * 100)}%` as const;
    const points: string[] = [pct(minPx), pct(fitPx), pct(maxPx)];
    return Array.from(new Set(points));
  }, [contentHeight, SCREEN_H]);

  const FIT_INDEX = Math.floor(snapPoints.length / 2);

  const lastSnapKeyRef = useRef('');
  const snapKey = snapPoints.join('|');
  if (lastSnapKeyRef.current !== snapKey) {
    lastSnapKeyRef.current = snapKey;
    setTimeout(() => sheetRef.current?.snapToIndex(FIT_INDEX), 0);
  }

  const baseEstimate = cleanType
    ? cleanType.basePrice +
      Object.values(rooms).reduce((n, v) => n + v, 0) * cleanType.perRoomPrice +
      Object.values(extras).reduce((n, v) => n + v, 0) * 8
    : 0;
  const promoDiscount = promo
    ? promo.percentOff != null
      ? Math.round(baseEstimate * (promo.percentOff / 100) * 100) / 100
      : promo.amountOff ?? 0
    : 0;
  const estimate = Math.max(0, baseEstimate - promoDiscount);

  // Is Instant? → hide date/time
  const isOneTime = frequency.kind === 'one_time';

  // Display label for frequency trigger
  const frequencyLabel = useMemo(() => {
    if (frequency.kind === 'one_time') return 'Instant';
    const found = RECURRING_OPTIONS.find((o) => o.key === frequency.interval);
    return found ? found.label : 'Recurring';
  }, [frequency]);

  // Display label for "When" trigger — changes based on frequency
  const whenLabel = useMemo(() => {
    if (isOneTime) return 'Schedule after booking';
    if (date && time) {
      return `${date.toLocaleDateString()} · ${time.hour}:${String(
        time.minute,
      ).padStart(2, '0')} ${time.ampm}`;
    }
    return 'Pick start date & time';
  }, [isOneTime, date, time]);

  useEffect(() => {
    const onBackPress = () => {
      if (addressModalOpen) {
        setAddressModalOpen(false);
        return true;
      }
      if (sheetKind) {
        setSheetKind(null);
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [addressModalOpen, sheetKind]);

  const handleAddressConfirm = (a: PickedAddress) => {
    setPicked(a);
    setAddressModalOpen(false);
  };

  const pickRecent = (r: RecentLocation) => {
    setPicked({ label: r.sublabel ?? r.label, lat: r.lat, lng: r.lng } as PickedAddress);
  };

  const book = () => {
    if (!picked) {
      Alert.alert(t('errors.generic'), t('home.address_required'));
      return;
    }
    if (!cleanType) {
      Alert.alert(t('errors.generic'), t('home.clean_type_required'));
      return;
    }
    navigation.navigate('ActiveClean');
  };

  const onSheetScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const atTop = e.nativeEvent.contentOffset.y <= 2;
    sheetRef.current?.setScrollAtTop(atTop);
  };

  // ── Trigger row ─────────────────────────────────────────
 // ── Trigger row ─────────────────────────────────────────
const TriggerRow: React.FC<{
  icon: any;
  label: string;
  value?: string;
  placeholder: string;
  filled: boolean;
  onPress: () => void;
  disabled?: boolean;
  highlight?: boolean;
}> = ({ icon, label, value, placeholder, filled, onPress, disabled, highlight }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: 14,
        backgroundColor: disabled
          ? colors.surfaceMuted ?? `${colors.primary}04`
          : highlight
          ? `${colors.primary}0F`
          : filled
          ? `${colors.primary}0A`
          : colors.surface,
        borderWidth: highlight ? 2 : 1,
        borderColor: disabled
          ? colors.border
          : highlight
          ? colors.primary
          : filled
          ? colors.primary
          : colors.border,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {/* Icon */}
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: disabled
            ? `${colors.primary}08`
            : filled || highlight
            ? colors.primary
            : `${colors.primary}14`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather
          name={icon}
          size={18}
          color={disabled || !(filled || highlight) ? colors.primary : '#FFFFFF'}
        />
      </View>

      {/* Label + value */}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            color: disabled ? colors.textMuted : colors.primary,
            marginBottom: 3,
          }}
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: '600',
            color: disabled
              ? colors.textMuted
              : filled
              ? colors.textPrimary
              : colors.textSecondary,
          }}
        >
          {value || placeholder}
        </Text>
      </View>

      {/* Chevron */}
      {!disabled && (
        <Feather name="chevron-down" size={20} color={colors.textMuted} />
      )}
    </Pressable>
  );
};

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MapView
        style={{ flex: 1 }}
        pointerEvents={sheetIndex > 0 ? 'none' : 'auto'}
        initialRegion={DEFAULT_REGION}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        userInterfaceStyle={Platform.OS === 'ios' ? mapUI : undefined}
        customMapStyle={Platform.OS === 'android' ? (isDark ? GOOGLE_DARK_STYLE : []) : undefined}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      >
        {picked && (
          <Marker coordinate={{ latitude: picked.lat, longitude: picked.lng }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 0.5,
                borderColor: '#FFFFFF',
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 3,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            >
              <Feather name="home" size={12} color="#FFFFFF" />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Floating profile */}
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
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.18,
            shadowRadius: 14,
            elevation: 10,
          }}
        >
          <Avatar name={`${mockUser.firstName} ${mockUser.lastName}`} uri={mockUser.avatar} size={32} />
          <View>
            <Text variant="caption" color="textMuted" style={{ fontSize: 10, lineHeight: 13 }}>
              {t('home.greeting', { name: mockUser.firstName })}
            </Text>
            <Text variant="bodySmall" numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', marginTop: 1 }}>
              {mockUser.firstName} {mockUser.lastName}
            </Text>
          </View>
        </Pressable>
      </View>

      <BottomSheet
        ref={sheetRef}
        snapPoints={snapPoints}
        initialIndex={FIT_INDEX}
        onIndexChange={setSheetIndex}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: spacing.md,
              paddingTop: SHEET_INNER_TOP_PADDING,
              paddingBottom: SHEET_INNER_BOTTOM_PADDING,
            }}
            scrollEnabled={sheetIndex > 0}
            onScroll={onSheetScroll}
            scrollEventThrottle={16}
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            <View onContentLayout>
              <View style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}>
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    letterSpacing: 0.6,
                    fontWeight: '600',
                  }}
                >
                  Book a cleaning
                </Text>
                <Text variant="h2" style={{ fontSize: 24, marginTop: 4, lineHeight: 30 }}>
                  What do you need?
                </Text>
              </View>

              <View style={{ gap: spacing.sm }}>
                <TriggerRow
                  icon="map-pin"
                  label="Address"
                  value={picked?.label}
                  placeholder="Choose address"
                  filled={!!picked}
                  onPress={() => setAddressModalOpen(true)}
                />

                <TriggerRow
                  icon="home"
                  label="Service"
                  value={cleanType?.name}
                  placeholder="Choose service"
                  filled={!!cleanType}
                  onPress={() => setSheetKind('service')}
                />

                {/* ── Frequency trigger — prominent ── */}
                <TriggerRow
                  icon="repeat"
                  label="How often?"
                  value={frequencyLabel}
                  placeholder="Choose frequency"
                  filled
                  highlight={frequency.kind === 'recurring'}
                  onPress={() => setSheetKind('schedule')}
                />

           
              </View>

              {!picked && RECENT_LOCATIONS.length > 0 && (
                <View style={{ marginTop: spacing.md }}>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                      fontWeight: '600',
                      marginBottom: spacing.sm,
                    }}
                  >
                    Recent
                  </Text>
                  <View style={{ gap: spacing.xs }}>
                    {RECENT_LOCATIONS.map((r) => (
                      <Pressable
                        key={r.id}
                        onPress={() => pickRecent(r)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: spacing.sm,
                          paddingVertical: spacing.sm + 2,
                          paddingHorizontal: spacing.md,
                          borderRadius: 12,
                          backgroundColor: colors.surfaceMuted ?? `${colors.primary}06`,
                        }}
                      >
                        <Feather name={r.icon} size={14} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                          <Text variant="bodySmall" style={{ fontSize: 13, fontWeight: '600' }}>
                            {r.label}
                          </Text>
                          <Text variant="caption" color="textMuted" style={{ fontSize: 11, marginTop: 1 }}>
                            {r.sublabel}
                          </Text>
                        </View>
                        <Feather name="arrow-right" size={14} color={colors.textMuted} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              <View style={{ marginTop: spacing.md }}>
                <PromoCodeBlock
                  applied={promo}
                  onApply={setPromo}
                  onRemove={() => setPromo(null)}
                  baseAmount={baseEstimate}
                />
              </View>

              <View style={{ marginTop: spacing.md }}>
                <EstimateCard amount={estimate} />
              </View>

              <View style={{ marginTop: spacing.md }}>
                <SwipeToFind
                  label={t('home.swipe_to_find')}
                  onComplete={book}
                  disabled={!picked || !cleanType}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </BottomSheet>

      {/* Service picker modal — unchanged */}
      <Modal
        visible={sheetKind === 'service'}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSheetKind(null)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              paddingTop: insets.top + spacing.sm,
              paddingBottom: spacing.sm,
              paddingHorizontal: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              borderBottomWidth: 0.5,
              borderBottomColor: colors.divider,
            }}
          >
            <Pressable onPress={() => setSheetKind(null)} hitSlop={8}>
              <Feather name="x" size={24} color={colors.textPrimary} />
            </Pressable>
            <Text variant="h3" style={{ fontSize: 18, flex: 1 }}>
              Choose your service
            </Text>
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.lg) + 80,
            }}
          >
            <ServicePickerContent
              cleanType={cleanType}
              onSelectType={setCleanType}
              rooms={rooms}
              onChangeRooms={setRooms}
              extras={extras}
              onChangeExtras={setExtras}
            />
          </ScrollView>

          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              backgroundColor: colors.surface,
              borderTopWidth: 0.5,
              borderTopColor: colors.divider,
            }}
          >
            <Button label="Done" onPress={() => setSheetKind(null)} size="lg" />
          </View>
        </View>
      </Modal>

      {/* Schedule modal — has the frequency pills inside now */}
      <Modal
        visible={sheetKind === 'schedule'}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSheetKind(null)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              paddingTop: insets.top + spacing.sm,
              paddingBottom: spacing.sm,
              paddingHorizontal: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              borderBottomWidth: 0.5,
              borderBottomColor: colors.divider,
            }}
          >
            <Pressable onPress={() => setSheetKind(null)} hitSlop={8}>
              <Feather name="x" size={24} color={colors.textPrimary} />
            </Pressable>
            <Text variant="h3" style={{ fontSize: 18, flex: 1 }}>
              {isOneTime ? 'How often?' : 'Schedule'}
            </Text>
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.lg) + 80,
            }}
          >
            <ScheduleContent
              frequency={frequency}
              setFrequency={setFrequency}
              date={date}
              setDate={setDate}
              time={time}
              setTime={setTime}
              frequencyId={frequencyId}
              setFrequencyId={setFrequencyId}
              notes={notes}
              setNotes={setNotes}
              isOneTime={isOneTime}
            />
          </ScrollView>

          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              backgroundColor: colors.surface,
              borderTopWidth: 0.5,
              borderTopColor: colors.divider,
            }}
          >
            <Button label="Done" onPress={() => setSheetKind(null)} size="lg" />
          </View>
        </View>
      </Modal>

      <AddressModal
        visible={addressModalOpen}
        initial={picked}
        onClose={() => setAddressModalOpen(false)}
        onConfirm={handleAddressConfirm}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// SERVICE PICKER (unchanged)
// ═══════════════════════════════════════════════════════════
const ServicePickerContent: React.FC<{
  cleanType?: CleanType;
  onSelectType: (c: CleanType) => void;
  rooms: CleanRooms;
  onChangeRooms: (r: CleanRooms) => void;
  extras: CleanExtras;
  onChangeExtras: (e: CleanExtras) => void;
}> = ({ cleanType, onSelectType, rooms, onChangeRooms, extras, onChangeExtras }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const roomCount = Object.values(rooms).reduce((n, v) => n + v, 0);
  const extraCount = Object.values(extras).reduce((n, v) => n + v, 0);

  const getDesc = () => {
    if (!cleanType) return null;
    const key = cleanType.id === 1 ? 'basic' : cleanType.id === 2 ? 'deep' : 'move';
    return CLEAN_DESCRIPTIONS[key];
  };
  const desc = getDesc();

  return (
    <View style={{ gap: spacing.lg }}>
      <View>
        <Text
          variant="caption"
          color="textMuted"
          style={{
            fontSize: 11,
            letterSpacing: 0.6,
            fontWeight: '700',
            marginBottom: spacing.sm,
          }}
        >
          Pick a service
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {mockCleanTypes.map((type) => {
            const active = cleanType?.id === type.id;
            return (
              <Pressable
                key={type.id}
                onPress={() => onSelectType(type)}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  paddingHorizontal: spacing.sm,
                  borderRadius: 12,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? `${colors.primary}0F` : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <Text
                  variant="bodySmall"
                  numberOfLines={2}
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: active ? colors.primary : colors.textPrimary,
                    textAlign: 'center',
                    lineHeight: 15,
                  }}
                >
                  {type.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {desc && (
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
              marginBottom: spacing.sm,
            }}
          >
            What's included
          </Text>
          <View
            style={{
              padding: spacing.md,
              borderRadius: 12,
              backgroundColor: colors.surfaceMuted ?? `${colors.primary}06`,
              gap: spacing.sm,
            }}
          >
            <Text
              variant="bodySmall"
              color="textSecondary"
              style={{ fontSize: 12, lineHeight: 17, marginBottom: 2 }}
            >
              {desc.summary}
            </Text>
            {desc.sections.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
                <Feather
                  name="check"
                  size={12}
                  color={colors.primary}
                  style={{ marginTop: 3 }}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="bodySmall" style={{ fontSize: 12, fontWeight: '700' }}>
                    {s.title}
                  </Text>
                  <Text
                    variant="caption"
                    color="textSecondary"
                    style={{ fontSize: 11, lineHeight: 15, marginTop: 1 }}
                  >
                    {s.body}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.sm,
          }}
        >
          <Text
            variant="caption"
            color="textMuted"
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
            }}
          >
            How many rooms?
          </Text>
          <Text variant="caption" color="primary" style={{ fontSize: 11, fontWeight: '700' }}>
            {roomCount} selected
          </Text>
        </View>
        <View style={{ gap: spacing.sm }}>
          <RoomCounterGrid rooms={rooms} onChange={onChangeRooms} page={0} />
          <RoomCounterGrid rooms={rooms} onChange={onChangeRooms} page={1} />
        </View>
      </View>

      <View>
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.sm,
    }}
  >
    <Text
      variant="caption"
      color="textMuted"
      style={{
        fontSize: 11,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        fontWeight: '700',
      }}
    >
      Extras (optional)
    </Text>
    <Text variant="caption" color="primary" style={{ fontSize: 11, fontWeight: '700' }}>
      {extraCount} selected
    </Text>
  </View>

  {/* ── Legend ──────────────────────────────────────── */}
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing.xs,
      paddingVertical: spacing.xs + 2,
      paddingHorizontal: spacing.sm,
      marginBottom: spacing.sm,
      borderRadius: radius.sm ?? 8,
      backgroundColor: colors.surfaceMuted ?? `${colors.primary}06`,
    }}
  >
    <Feather name="info" size={11} color={colors.textMuted} style={{ marginRight: 2 }} />

    {/* 0 — Outside only */}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View
        style={{
          minWidth: 16,
          height: 16,
          paddingHorizontal: 4,
          borderRadius: 4,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF', lineHeight: 12 }}>
          0
        </Text>
      </View>
      <Text variant="caption" color="textMuted" style={{ fontSize: 10, lineHeight: 12 }}>
        Outside only
      </Text>
    </View>

    <Text variant="caption" color="textMuted" style={{ fontSize: 10, opacity: 0.5 }}>
      ·
    </Text>

    {/* 1 — Inside + outside */}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View
        style={{
          minWidth: 16,
          height: 16,
          paddingHorizontal: 4,
          borderRadius: 4,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF', lineHeight: 12 }}>
          1
        </Text>
      </View>
      <Text variant="caption" color="textMuted" style={{ fontSize: 10, lineHeight: 12 }}>
        Inside + outside
      </Text>
    </View>
  </View>

  <ExtrasGrid extras={extras} onChange={onChangeExtras} page={0} />
</View>

    </View>
  );
};

// ═══════════════════════════════════════════════════════════
// SCHEDULE CONTENT — Frequency pills + conditional date/time
// ═══════════════════════════════════════════════════════════
const ScheduleContent: React.FC<{
  frequency: FrequencyValue;
  setFrequency: (v: FrequencyValue) => void;
  date: Date | null;
  setDate: (d: Date | null) => void;
  time: TimeValue;
  setTime: (t: TimeValue) => void;
  frequencyId?: number;
  setFrequencyId: (id?: number) => void;
  notes: string;
  setNotes: (n: string) => void;
  isOneTime: boolean;
}> = ({
  frequency,
  setFrequency,
  date,
  setDate,
  time,
  setTime,
  frequencyId,
  setFrequencyId,
  notes,
  setNotes,
  isOneTime,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <View style={{ gap: spacing.lg }}>
      {/* ── 1. Frequency — big prominent pills ──────────── */}
      <View>
        <Text
          variant="caption"
          color="textMuted"
          style={{
            fontSize: 11,
            letterSpacing: 0.6,
            fontWeight: '700',
            marginBottom: spacing.sm,
          }}
        >
          How often?
        </Text>

        {/* Instant vs Recurring — big primary choice */}
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Pressable
            onPress={() => setFrequency({ kind: 'one_time' })}
            style={{
              flex: 1,
              paddingVertical: spacing.md,
              borderRadius: radius.md ?? 14,
              borderWidth: frequency.kind === 'one_time' ? 2 : 1,
              borderColor:
                frequency.kind === 'one_time' ? colors.primary : colors.border,
              backgroundColor:
                frequency.kind === 'one_time'
                  ? `${colors.primary}0F`
                  : colors.surface,
              alignItems: 'center',
              gap: 6,
            }}
          >
           
            <Text
              variant="body"
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: frequency.kind === 'one_time' ? colors.primary : colors.textPrimary,
              }}
            >
              Instant
            </Text>
           
          </Pressable>

          <Pressable
            onPress={() => {
              setFrequency({
                kind: 'recurring',
                interval: frequency.interval ?? 'weekly',
              });
            }}
            style={{
              flex: 1,
              paddingVertical: spacing.md,
              borderRadius: radius.md ?? 14,
              borderWidth: frequency.kind === 'recurring' ? 2 : 1,
              borderColor:
                frequency.kind === 'recurring' ? colors.primary : colors.border,
              backgroundColor:
                frequency.kind === 'recurring'
                  ? `${colors.primary}0F`
                  : colors.surface,
              alignItems: 'center',
              gap: 6,
            }}
          >
         
            <Text
              variant="body"
              style={{
                fontSize: 14,
                fontWeight: '700',
                color:
                  frequency.kind === 'recurring' ? colors.primary : colors.textPrimary,
              }}
            >
              Recurring
            </Text>
           
          </Pressable>

           <Pressable
            onPress={() => {
              setFrequency({
                kind: 'custom',
                interval: frequency.interval ?? 'weekly',
              });
            }}
            style={{
              flex: 1,
              paddingVertical: spacing.md,
              borderRadius: radius.md ?? 14,
              borderWidth: frequency.kind === 'custom' ? 2 : 1,
              borderColor:
                frequency.kind === 'custom' ? colors.primary : colors.border,
              backgroundColor:
                frequency.kind === 'custom'
                  ? `${colors.primary}0F`
                  : colors.surface,
              alignItems: 'center',
              gap: 6,
            }}
          >
         
            <Text
              variant="body"
              style={{
                fontSize: 14,
                fontWeight: '700',
                color:
                  frequency.kind === 'recurring' ? colors.primary : colors.textPrimary,
              }}
            >
              Custom
            </Text>
           
          </Pressable>
        </View>

        {/* Recurring sub-options — only shown when recurring is picked */}
        {frequency.kind === 'recurring' && (
          <View style={{ gap: spacing.xs }}>
            {RECURRING_OPTIONS.map((opt) => {
              const active = frequency.interval === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() =>
                    setFrequency({ kind: 'recurring', interval: opt.key })
                  }
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: spacing.sm + 2,
                    paddingHorizontal: spacing.md,
                    borderRadius: 12,
                    backgroundColor: active
                      ? `${colors.primary}0F`
                      : colors.surfaceMuted ?? `${colors.primary}04`,
                    borderWidth: active ? 1.5 : 0,
                    borderColor: active ? colors.primary : 'transparent',
                    gap: spacing.sm,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      borderWidth: 2,
                      borderColor: active ? colors.primary : colors.textMuted,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {active && (
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: colors.primary,
                        }}
                      />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      variant="bodySmall"
                      style={{
                        fontSize: 14,
                        fontWeight: active ? '700' : '500',
                        color: active ? colors.primary : colors.textPrimary,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </View>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ fontSize: 11 }}
                  >
                    {opt.hint}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* ── 2. Date & time — only for recurring ──────────── */}
      {!isOneTime && (
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
              marginBottom: spacing.sm,
            }}
          >
            Start date & time
          </Text>
          <ScheduleSelector
            date={date}
            time={time}
            frequencyId={frequencyId}
            onDate={setDate}
            onTime={setTime}
            onFrequency={setFrequencyId}
          />
        </View>
      )}

      {/* ── 3. Instant notice ───────────────────────────── */}
      {isOneTime && (
        <View
          style={{
            padding: spacing.md,
            borderRadius: 12,
            backgroundColor: `${colors.primary}08`,
            borderWidth: 1,
            borderColor: `${colors.primary}20`,
            flexDirection: 'row',
            gap: spacing.sm,
            alignItems: 'flex-start',
          }}
        >
          <Feather name="info" size={16} color={colors.primary} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text variant="bodySmall" style={{ fontSize: 13, fontWeight: '700' }}>
              We'll schedule this for you
            </Text>
            <Text
              variant="caption"
              color="textSecondary"
              style={{ fontSize: 12, lineHeight: 17, marginTop: 4 }}
            >
              After booking, we'll match you with a cleaner and confirm the best date and
              time together.
            </Text>
          </View>
        </View>
      )}

      {/* ── 4. Notes ────────────────────────────────────── */}
      <View>
        <Text
          variant="caption"
          color="textMuted"
          style={{
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            fontWeight: '700',
            marginBottom: spacing.sm,
          }}
        >
          Notes (optional)
        </Text>
        <Input
          placeholder="Anything the cleaner should know?"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </View>
    </View>
  );
};