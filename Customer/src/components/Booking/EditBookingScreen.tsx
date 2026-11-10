// Customer/src/components/Booking/EditBookingScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  Modal,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Button, Screen, AppBar, Input, Card } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getOneBooking } from '../../state/actions/bookings/getOneBooking';
import { editBookings } from '../../state/actions/bookings/editBookings';
import {
  combineDateAndTime,
  formatDateOnly,
  formatCurrency,
  safeCurrencyCode,
} from '../../lib/format';
import DatePicker from '../../ui/pickers/DatePicker';
import TimePicker, { TimeValue } from '../../ui/pickers/TimePicker';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'EditBooking'>;

const APP_BAR_HEIGHT = 56;

/**
 * Build a 12h TimeValue from a Date.
 */
const toTimeValue = (d: Date): TimeValue =>
  ({
    hour: ((d.getHours() + 11) % 12) + 1,
    minute: d.getMinutes(),
    ampm: d.getHours() >= 12 ? 'PM' : 'AM',
  } as TimeValue);

const toHHMM = (tv: TimeValue): string => {
  if (!tv) return '00:00';
  let h = tv.hour % 12;
  if (tv.ampm === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${String(tv.minute).padStart(2, '0')}`;
};

/* ───────── Room / extra config ───────── */

const ROOM_LABELS: { key: string; singular: string; plural: string; min: number }[] = [
  { key: 'bedrooms', singular: 'Bedroom', plural: 'Bedrooms', min: 1 },
  { key: 'washrooms', singular: 'Washroom', plural: 'Washrooms', min: 1 },
  { key: 'kitchens', singular: 'Kitchen', plural: 'Kitchens', min: 0 },
  { key: 'livingrooms', singular: 'Living room', plural: 'Living rooms', min: 0 },
  { key: 'dinningrooms', singular: 'Dining room', plural: 'Dining rooms', min: 0 },
  { key: 'laundryrooms', singular: 'Laundry room', plural: 'Laundry rooms', min: 0 },
  { key: 'officerooms', singular: 'Office / Den', plural: 'Offices / Dens', min: 0 },
  { key: 'otherrooms', singular: 'Other room', plural: 'Other rooms', min: 0 },
];

const EXTRA_LABELS: { key: string; singular: string; plural: string }[] = [
  { key: 'refridgerator', singular: 'Refrigerator', plural: 'Refrigerators' },
  { key: 'stove', singular: 'Stove', plural: 'Stoves' },
  { key: 'dish_washer', singular: 'Dishwasher', plural: 'Dishwashers' },
  { key: 'microwave', singular: 'Microwave', plural: 'Microwaves' },
];

const fullName = (u: any): string => {
  if (!u) return '';
  const first = u.firstName ?? u.first_name ?? '';
  const last = u.lastName ?? u.last_name ?? '';
  return `${first} ${last}`.trim() || u.name || '';
};

export default function EditBookingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const { bookingDetails, pending } = useSelector(
    (s: RootState) => s.bookings,
  );

  const passedBooking = (route.params as any)?.booking;
  const bookingId =
    (route.params as any)?.bookingId ?? passedBooking?.id;

  useEffect(() => {
    if (passedBooking?.id) return;
    if (!bookingId) return;
    dispatch(getOneBooking(bookingId));
  }, [dispatch, bookingId, passedBooking?.id]);

  const booking: any = passedBooking ?? bookingDetails;

  /* ───── Normalisers ───── */

  const roomsSrc = booking?.rooms ?? {};
  const readRoom = (key: string): number => {
    const nested = roomsSrc?.[
      key === 'livingrooms'
        ? 'livingRooms'
        : key === 'dinningrooms'
        ? 'diningRooms'
        : key === 'laundryrooms'
        ? 'laundryRooms'
        : key === 'officerooms'
        ? 'officeRooms'
        : key === 'otherrooms'
        ? 'otherRooms'
        : key
    ];
    if (nested != null) return Number(nested);
    return Number(booking?.[key] ?? 0);
  };

  const readExtra = (key: string): number =>
    Number(booking?.extras?.[key] ?? 0);

  const serviceName =
    booking?.cleanType?.name ?? booking?.clean_type?.name ?? '—';
  const address = booking?.address ?? booking?.location ?? '—';
  const currency = safeCurrencyCode(
    booking?.currency ?? booking?.country?.currency,
    'CAD',
  );
  const totalAmount = Number(
    booking?.totalAmount ?? booking?.amount_total ?? booking?.amount ?? 0,
  );
  const cleaner =
    booking?.cleaner ??
    booking?.clean_cleaners?.find?.((c: any) => c?.user)?.user ??
    null;
  const cleanerName = fullName(cleaner);

  const bookingType = Number(booking?.type ?? 0); // 0 = one-time, 1 = recurring, 2 = custom
  const isRecurring = bookingType === 1;
  const isCustom = bookingType === 2;
  const isScheduled = isRecurring || isCustom;

  /* ───── Editable form state ───── */

  const initialDate = booking?.schedule_date
    ? new Date(booking.schedule_date)
    : booking?.scheduledFor
    ? new Date(booking.scheduledFor)
    : null;

  const [rooms, setRooms] = useState<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    ROOM_LABELS.forEach((r) => {
      out[r.key] = Math.max(r.min, readRoom(r.key));
    });
    return out;
  });

  const [extras, setExtras] = useState<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    EXTRA_LABELS.forEach((e) => {
      out[e.key] = Math.max(0, readExtra(e.key));
    });
    return out;
  });

  const [date, setDate] = useState<Date | null>(initialDate);
  const [time, setTime] = useState<TimeValue>(
    initialDate ? toTimeValue(initialDate) : null,
  );
  const [notes, setNotes] = useState(
    booking?.notes ?? booking?.raw?.notes ?? '',
  );

  const [saving, setSaving] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  // Re-seed when the underlying booking changes (id switch).
  useEffect(() => {
    const src = booking?.schedule_date ?? booking?.scheduledFor;
    if (src) {
      const d = new Date(src);
      setDate(d);
      setTime(toTimeValue(d));
    }
    setNotes(booking?.notes ?? '');
    const nextRooms: Record<string, number> = {};
    ROOM_LABELS.forEach((r) => {
      nextRooms[r.key] = Math.max(r.min, readRoom(r.key));
    });
    setRooms(nextRooms);
    const nextExtras: Record<string, number> = {};
    EXTRA_LABELS.forEach((e) => {
      nextExtras[e.key] = Math.max(0, readExtra(e.key));
    });
    setExtras(nextExtras);
  }, [booking?.id]);

  /* ───── Validation ───── */

  const errors = useMemo(() => {
    const e: { date?: string; time?: string } = {};
    if (!date)
      e.date = t('edit_booking.validation.date_required', {
        defaultValue: 'Please select a date',
      });
    if (!time)
      e.time = t('edit_booking.validation.time_required', {
        defaultValue: 'Please select a time',
      });
    if (date) {
      const scheduled = new Date(date);
      if (time) {
        const h24 =
          time.ampm === 'PM'
            ? time.hour === 12
              ? 12
              : time.hour + 12
            : time.hour === 12
            ? 0
            : time.hour;
        scheduled.setHours(h24, time.minute, 0, 0);
      }
      if (scheduled.getTime() < Date.now()) {
        e.date = t('edit_booking.validation.date_in_past', {
          defaultValue: 'Scheduled date cannot be in the past',
        });
      }
    }
    return e;
  }, [date, time, t]);

  const isValid = Object.keys(errors).length === 0;

  /* ───── Save ───── */

  const handleSave = async () => {
        console.log('isValid',isValid)

    if ( !date || !time || !booking?.id) return;
    setSaving(true);
    try {
      const dateOnly = formatDateOnly(date);
      const timeOnly = toHHMM(time);
      const combined = combineDateAndTime(dateOnly, timeOnly);

      const payload = {
        location: booking.location ?? booking.address,
        position: booking.position,
        clean_type_id:
          booking.clean_type_id ?? booking.clean_type?.id ?? booking.cleanType?.id,
        cleaners: booking.cleaners ?? 1,
        bedrooms: rooms.bedrooms,
        washrooms: rooms.washrooms,
        kitchens: rooms.kitchens,
        otherrooms: rooms.otherrooms,
        livingrooms: rooms.livingrooms,
        dinningrooms: rooms.dinningrooms,
        laundryrooms: rooms.laundryrooms,
        officerooms: rooms.officerooms,
        extras: {
          refridgerator: extras.refridgerator,
          stove: extras.stove,
          dish_washer: extras.dish_washer,
          microwave: extras.microwave,
        },
        notes,
        delete: false,
        type: booking.type ?? 0,
        frequency: isRecurring ? booking.frequency ?? 0 : 0,
        occurrence: isRecurring ? 1 : 0,
        schedule_date: isScheduled ? combined.toISOString() : '',
        status: 1,
      };

      await dispatch(
        editBookings({ data: payload, id: booking.id, navigation }),
      ).unwrap();

      setSuccessVisible(true);
    } catch {
      Alert.alert(
        t('edit_booking.save_failed_title', { defaultValue: 'Save failed' }),
        t('edit_booking.save_failed_body', { defaultValue: 'Please try again.' }),
      );
    } finally {
      setSaving(false);
    }
  };

  /* ───── Guard ───── */

  if (!booking?.id) {
    return (
      <Screen padded={false}>
        <AppBar
          fixed
          showDivider
          title={t('booking.edit', { defaultValue: 'Edit booking' })}
          onBack={() => navigation.goBack()}
        />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xl,
            paddingTop: spacing.xl + APP_BAR_HEIGHT + 56,
          }}
        >
          <Feather name="alert-circle" size={48} color={colors.textMuted} />
          <Text variant="title" style={{ marginTop: spacing.md }}>
            {t('edit_booking.not_found', { defaultValue: 'Booking not found' })}
          </Text>
        </View>
      </Screen>
    );
  }

  /* ───── Render ───── */

  return (
    <Screen padded={false}>
      <AppBar
        showDivider
        title={t('booking.edit', { defaultValue: 'Edit booking' })}
        subtitle={serviceName}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={{
          paddingTop: 12,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.huge * 1.5,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ═══════════ READ-ONLY SUMMARY ═══════════ */}
        <Card style={{ padding: spacing.lg }}>
          <SectionHeader icon="file-text" title={t('edit_booking.summary', { defaultValue: 'Booking summary' })} />

          <SummaryRow icon="home" label={t('booking.fields.cleaning_type', { defaultValue: 'Type of cleaning' })} value={serviceName} />
          <SummaryRow icon="map-pin" label={t('booking.fields.address', { defaultValue: 'Address' })} value={address} isLast={false} />
          {cleanerName ? (
            <SummaryRow icon="user" label={t('booking.fields.cleaner', { defaultValue: 'Cleaner' })} value={cleanerName} />
          ) : null}
          <SummaryRow
            icon="credit-card"
            label={t('booking.fields.total', { defaultValue: 'Total (tax incl.)' })}
            value={formatCurrency(totalAmount, currency)}
            isLast
          />
        </Card>

        {/* ═══════════ ROOMS ═══════════ */}
        <Card style={{ padding: spacing.lg }}>
          <SectionHeader
            icon="grid"
            title={t('booking.fields.rooms', { defaultValue: 'Rooms included' })}
          />
          <View style={{ gap: 8 }}>
            {ROOM_LABELS.map((r) => (
              <StepperRow
                key={r.key}
                label={r.plural}
                value={rooms[r.key] ?? 0}
                min={r.min}
                max={20}
                onChange={(v) => setRooms((p) => ({ ...p, [r.key]: v }))}
              />
            ))}
          </View>
        </Card>

        {/* ═══════════ EXTRAS ═══════════ */}
        <Card style={{ padding: spacing.lg }}>
          <SectionHeader
            icon="plus-square"
            title={t('booking.sections.extras', { defaultValue: 'Extras' })}
          />
          <View style={{ gap: 8 }}>
            {EXTRA_LABELS.map((e) => (
              <StepperRow
                key={e.key}
                label={e.plural}
                value={extras[e.key] ?? 0}
                min={0}
                max={5}
                onChange={(v) => setExtras((p) => ({ ...p, [e.key]: v }))}
              />
            ))}
          </View>
        </Card>

        {/* ═══════════ DATE / TIME (only for scheduled) ═══════════ */}
        {isScheduled ? (
          <Card style={{ padding: spacing.lg }}>
            <SectionHeader
              icon="calendar"
              title={t('edit_booking.when_title', { defaultValue: 'When' })}
            />
            <View style={{ gap: spacing.md }}>
              <View>
                <DatePicker
                  value={date}
                  onChange={setDate}
                  label={t('booking.fields.date', { defaultValue: 'Date' })}
                />
                {errors.date && (
                  <Text
                    variant="caption"
                    style={{
                      color: colors.danger ?? '#EF4444',
                      marginTop: 4,
                      marginLeft: 4,
                    }}
                  >
                    {errors.date}
                  </Text>
                )}
              </View>
              <View>
                <TimePicker
                  value={time}
                  onChange={setTime}
                  label={t('booking.fields.time', { defaultValue: 'Time' })}
                />
                {errors.time && (
                  <Text
                    variant="caption"
                    style={{
                      color: colors.danger ?? '#EF4444',
                      marginTop: 4,
                      marginLeft: 4,
                    }}
                  >
                    {errors.time}
                  </Text>
                )}
              </View>
            </View>
          </Card>
        ) : null}

        {/* ═══════════ NOTES ═══════════ */}
        <Card style={{ padding: spacing.lg }}>
          <SectionHeader
            icon="edit-3"
            title={t('edit_booking.notes_title', { defaultValue: 'Notes for the cleaner' })}
          />
          <Input
            label={t('booking.fields.notes', { defaultValue: 'Notes' })}
            placeholder={t('home.notes_placeholder', {
              defaultValue: 'Anything the cleaner should know?',
            })}
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginTop: 6, marginLeft: 4 }}
          >
            {t('edit_booking.characters_count', {
              count: notes.length,
              max: 500,
              defaultValue: '{{count}}/{{max}} characters',
            })}
          </Text>
        </Card>

        {/* ═══════════ NEW SCHEDULE PREVIEW ═══════════ */}
        {isScheduled && date && time && (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.md ?? 12,
              backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Feather name="check-circle" size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text variant="bodySmall" color="textSecondary">
                {t('edit_booking.new_schedule', { defaultValue: 'New schedule' })}
              </Text>
              <Text variant="bodySmall">
                {date.toLocaleDateString(undefined, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                · {time.hour}:{String(time.minute).padStart(2, '0')} {time.ampm}
              </Text>
            </View>
          </View>
        )}

        {/* ═══════════ ACTIONS ═══════════ */}
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          <Button
            label={
              saving
                ? t('common.saving', { defaultValue: 'Saving…' })
                : t('common.save', { defaultValue: 'Save changes' })
            }
            onPress={handleSave}
            size="lg"
            loading={saving}
          />
          <Button
            label={t('common.cancel', { defaultValue: 'Cancel' })}
            onPress={() => navigation.goBack()}
            size="lg"
            variant="ghost"
          />
        </View>
      </ScrollView>

      {/* ═══════════ SUCCESS MODAL ═══════════ */}
      <SaveSuccessModal
        visible={successVisible}
        onClose={() => setSuccessVisible(false)}
        onViewBooking={() => {
          setSuccessVisible(false);
          navigation.replace('Tabs',{screen:'Schedule'});
          // Leave the user on this screen; the summary has updated via redux.
        }}
        onDone={() => {
          setSuccessVisible(false);
          navigation.goBack();
        }}
      />
    </Screen>
  );
}

/* ───────── Section header ───────── */

const SectionHeader: React.FC<{ icon: any; title: string }> = ({ icon, title }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: `${colors.primary}14`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <Text
        style={{
          fontSize: 13,
          lineHeight: 18,
          color: colors.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.6,
        }}
      >
        {title}
      </Text>
    </View>
  );
};

/* ───────── Summary row ───────── */

const SummaryRow: React.FC<{
  icon: any;
  label: string;
  value: string;
  isLast?: boolean;
}> = ({ icon, label, value, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Feather
        name={icon}
        size={18}
        color={colors.textMuted}
        style={{ marginTop: 2, marginRight: spacing.sm }}
      />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 13,
            lineHeight: 18,
            color: colors.textMuted,
            marginBottom: 3,
          }}
        >
          {label}
        </Text>
        <Text style={{ fontSize: 16, lineHeight: 22, color: colors.textPrimary }}>
          {value}
        </Text>
      </View>
    </View>
  );
};

/* ───────── Editable counter row ───────── */

const StepperRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, onChange }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const canDec = value > min;
  const canInc = value < max;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: spacing.md,
        borderRadius: 10,
        backgroundColor:
          value > min ? `${colors.primary}10` : colors.surfaceMuted ?? '#F3F4F6',
      }}
    >
      <Text
        style={{
          fontSize: 16,
          lineHeight: 22,
          color: colors.textPrimary,
          flex: 1,
        }}
      >
        {label}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          onPress={() => onChange(value - 1)}
          disabled={!canDec}
          hitSlop={8}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: canDec ? colors.primary : 'transparent',
            borderWidth: canDec ? 0 : 1,
            borderColor: colors.divider,
          }}
        >
          <Feather
            name="minus"
            size={18}
            color={canDec ? '#FFFFFF' : colors.textMuted}
          />
        </Pressable>

        <Text
          style={{
            minWidth: 24,
            textAlign: 'center',
            fontSize: 18,
            lineHeight: 24,
            color: colors.textPrimary,
          }}
        >
          {value}
        </Text>

        <Pressable
          onPress={() => onChange(value + 1)}
          disabled={!canInc}
          hitSlop={8}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: canInc ? colors.primary : 'transparent',
            borderWidth: canInc ? 0 : 1,
            borderColor: colors.divider,
          }}
        >
          <Feather
            name="plus"
            size={18}
            color={canInc ? '#FFFFFF' : colors.textMuted}
          />
        </Pressable>
      </View>
    </View>
  );
};

/* ───────── Animated success modal ───────── */

const SaveSuccessModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onViewBooking: () => void;
  onDone: () => void;
}> = ({ visible, onClose, onViewBooking, onDone }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();

  const backdrop = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    backdrop.setValue(0);
    scale.setValue(0.6);
    opacity.setValue(0);
    checkScale.setValue(0);

    Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 12,
        stiffness: 220,
        mass: 0.7,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(120),
        Animated.spring(checkScale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 9,
          stiffness: 260,
          mass: 0.6,
        }),
      ]),
    ]).start();
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: spacing.lg,
          opacity: backdrop,
        }}
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 380,
            backgroundColor: colors.surface,
            borderRadius: 24,
            padding: spacing.xl,
            alignItems: 'center',
            opacity,
            transform: [{ scale }],
          }}
        >
          <Animated.View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: '#D1F2DD',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.lg,
              transform: [{ scale: checkScale }],
            }}
          >
            <Feather name="check" size={44} color="#1B5E34" />
          </Animated.View>

          <Text
            style={{
              fontSize: 22,
              lineHeight: 28,
              color: colors.textPrimary,
              textAlign: 'center',
            }}
          >
            {t('edit_booking.saved_title', { defaultValue: 'Booking updated' })}
          </Text>
          <Text
            style={{
              fontSize: 15,
              lineHeight: 22,
              color: colors.textSecondary,
              textAlign: 'center',
              marginTop: 8,
              marginBottom: spacing.xl,
            }}
          >
            {t('edit_booking.saved_body', {
              defaultValue:
                'Your changes have been saved. The cleaner will be notified.',
            })}
          </Text>

          <View style={{ width: '100%', gap: spacing.sm }}>
            <Button
              label={t('edit_booking.view_booking', { defaultValue: 'View bookings' })}
              onPress={onViewBooking}
              size="lg"
            />
            <Button
              label={t('common.done', { defaultValue: 'Done' })}
              onPress={onDone}
              size="lg"
              variant="ghost"
            />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};