// src/components/Booking/EditBookingScreen.tsx
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Input } from '../../ui';
import { TimePicker, TimeValue } from '../../ui/pickers/TimePicker';
import DatePicker from '../../ui/pickers/DatePicker';

import { findMockBooking } from '../../domain/mocks/mockBooking';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'EditBooking'>;

const APP_BAR_HEIGHT = 56;

export default function EditBookingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const booking = findMockBooking(route.params.bookingId);
  const initialDate = booking ? new Date(booking.scheduledFor) : null;

  const [date, setDate] = useState<Date | null>(initialDate);
  const [time, setTime] = useState<TimeValue>(
    initialDate
      ? {
          hour: ((initialDate.getHours() + 11) % 12) + 1,
          minute: initialDate.getMinutes(),
          ampm: initialDate.getHours() >= 12 ? 'PM' : 'AM',
        }
      : null,
  );
  const [notes, setNotes] = useState(booking?.notes ?? '');
  const [saving, setSaving] = useState(false);

  // ── Validation ────────────────────────────────────────────
  const errors = useMemo(() => {
    const e: { date?: string; time?: string } = {};
    if (!date) e.date = 'Please select a date';
    if (!time) e.time = 'Please select a time';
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
        e.date = 'Scheduled date cannot be in the past';
      }
    }
    return e;
  }, [date, time]);

  const isValid = Object.keys(errors).length === 0;

  // ── Dirty check ───────────────────────────────────────────
  const isDirty = useMemo(() => {
    if (!booking) return false;
    const dateChanged =
      (date?.getTime() ?? 0) !== (initialDate?.getTime() ?? 0);
    const timeChanged =
      !initialDate ||
      !time ||
      time.hour !== ((initialDate.getHours() + 11) % 12) + 1 ||
      time.minute !== initialDate.getMinutes() ||
      time.ampm !== (initialDate.getHours() >= 12 ? 'PM' : 'AM');
    const notesChanged = notes !== (booking.notes ?? '');
    return dateChanged || timeChanged || notesChanged;
  }, [booking, date, time, notes, initialDate]);

  // ── Back with unsaved-changes guard ──────────────────────
  const handleBack = () => {
    if (isDirty) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
      navigation.goBack();
    }
  };

  // ── Save ─────────────────────────────────────────────────
  const handleSave = async () => {
    if (!isValid || !date || !time) return;
    setSaving(true);
    try {
      // TODO: call API to save changes
      await new Promise((r) => setTimeout(r, 700));
      navigation.goBack();
    } catch {
      Alert.alert('Save failed', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Booking not found fallback ───────────────────────────
  if (!booking) {
    return (
      <Screen padded={false}>
        <AppBar
          fixed
          showDivider
          title={t('booking.edit')}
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
            Booking not found
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}
          >
            This booking may have been deleted or is no longer available.
          </Text>
          <Button
            label="Go back"
            onPress={() => navigation.goBack()}
            size="lg"
          />
        </View>
      </Screen>
    );
  }

  const headerTopSpace = APP_BAR_HEIGHT + 48; // extra safety for inset

  return (
    <Screen padded={false}>
      {/* ── Fixed AppBar ───────────────────────────────────── */}
      <AppBar
        showDivider
        title={t('booking.edit')}
        subtitle={booking.cleanType.name}
        onBack={handleBack}
      />

      <ScrollView
        contentContainerStyle={{
          paddingTop: 12, // AppBar height already handled by Screen if it accounts for insets
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.huge * 1.5,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Section: When ──────────────────────────────── */}
        <View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: spacing.md,
            }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.md ?? 8,
                backgroundColor: `${colors.primary}1A`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: spacing.sm,
              }}
            >
              <Feather name="calendar" size={14} color={colors.primary} />
            </View>
            <Text variant="title">When</Text>
          </View>

          <View style={{ gap: spacing.md }}>
            <View>
              <DatePicker
                value={date}
                onChange={setDate}
                label={t('booking.fields.date')}
              />
              {errors.date && (
                <Text
                  variant="caption"
                  style={{ color: colors.danger ?? '#EF4444', marginTop: 4, marginLeft: 4 }}
                >
                  {errors.date}
                </Text>
              )}
            </View>

            <View>
              <TimePicker
                value={time}
                onChange={setTime}
                label={t('booking.fields.time')}
              />
              {errors.time && (
                <Text
                  variant="caption"
                  style={{ color: colors.danger ?? '#EF4444', marginTop: 4, marginLeft: 4 }}
                >
                  {errors.time}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* ── Section: Notes ─────────────────────────────── */}
        <View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: spacing.md,
            }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.md ?? 8,
                backgroundColor: `${colors.primary}1A`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: spacing.sm,
              }}
            >
              <Feather name="edit-3" size={14} color={colors.primary} />
            </View>
            <Text variant="title">Notes for the cleaner</Text>
          </View>

          <Input
            label={t('booking.fields.notes')}
            placeholder={t('home.notes_placeholder')}
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginTop: 6, marginLeft: 4 }}
          >
            {notes.length}/500 characters
          </Text>
        </View>

        {/* ── Summary ────────────────────────────────────── */}
        {date && time && (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.md ?? 12,
              backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Feather
              name="check-circle"
              size={18}
              color={colors.primary}
            />
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text variant="bodySmall" color="textSecondary">
                New schedule
              </Text>
              <Text variant="bodySmall" style={{ fontWeight: '600' }}>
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

        {/* ── Actions ────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          <Button
            label={saving ? 'Saving…' : t('common.save')}
            onPress={handleSave}
            size="lg"
            disabled={!isValid || !isDirty || saving}
            loading={saving}
          />
          <Button
            label={t('common.cancel')}
            onPress={handleBack}
            size="lg"
            variant="ghost"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}