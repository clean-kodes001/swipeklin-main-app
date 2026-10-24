// src/components/Auth/steps/DatePickerModal.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Modal,
  Pressable,
  ScrollView,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../Customer/src/theme';
import { Text, Button } from '../../Customer/src/ui';

// ── Types ────────────────────────────────────────────────
type PickerMode = 'date' | 'month-year';

interface Props {
  visible: boolean;
  value: Date | null;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  title?: string;
  /** 'date' (default) picks day+month+year. 'month-year' picks month+year only. */
  mode?: PickerMode;
  /** Label for the confirm button, e.g. 'Confirm' or 'Save' */
  confirmLabel?: string;
}

// ── Constants ────────────────────────────────────────────
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ── Helpers ──────────────────────────────────────────────
const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const isSameDay = (a: Date | null, y: number, m: number, d: number) =>
  !!a && a.getFullYear() === y && a.getMonth() === m && a.getDate() === d;

const clampYear = (y: number, min?: Date, max?: Date) => {
  const minY = min?.getFullYear() ?? 1900;
  const maxY = max?.getFullYear() ?? new Date().getFullYear() + 10;
  return Math.max(minY, Math.min(y, maxY));
};

// ════════════════════════════════════════════════════════
// Component
// ════════════════════════════════════════════════════════
const DatePickerModal: React.FC<Props> = ({
  visible,
  value,
  onClose,
  onConfirm,
  minimumDate,
  maximumDate,
  title = 'Select date',
  mode = 'date',
  confirmLabel = 'Confirm',
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  // ── Internal state ──────────────────────────────────────
  const today = useMemo(() => new Date(), []);

  const [cursorYear, setCursorYear] = useState(
    (value ?? today).getFullYear(),
  );
  const [cursorMonth, setCursorMonth] = useState(
    (value ?? today).getMonth(),
  );
  const [selected, setSelected] = useState<Date | null>(value);

  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);

  // Reset when reopening
  useEffect(() => {
    if (visible) {
      const d = value ?? today;
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
      setSelected(value);
      setYearPickerOpen(false);
      setMonthPickerOpen(false);
    }
  }, [visible, value, today]);

  // ── Derived data ────────────────────────────────────────
  const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
  const firstWeekday = new Date(cursorYear, cursorMonth, 1).getDay();

  const cells: (number | null)[] = useMemo(() => {
    const arr: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [firstWeekday, daysInMonth]);

  const minYear = minimumDate?.getFullYear() ?? 1900;
  const maxYear = maximumDate?.getFullYear() ?? today.getFullYear() + 10;
  const yearList = useMemo(
    () =>
      Array.from(
        { length: maxYear - minYear + 1 },
        (_, i) => maxYear - i, // descending (recent years first)
      ),
    [minYear, maxYear],
  );

  // ── Validation ──────────────────────────────────────────
  const isDayDisabled = (day: number) => {
    const d = new Date(cursorYear, cursorMonth, day);
    if (minimumDate && startOfDay(d) < startOfDay(minimumDate)) return true;
    if (maximumDate && startOfDay(d) > startOfDay(maximumDate)) return true;
    return false;
  };

  const isMonthDisabled = (m: number) => {
    // Disable months entirely outside the min/max year
    const y = cursorYear;
    const firstOfMonth = new Date(y, m, 1);
    const lastOfMonth = new Date(y, m + 1, 0);
    if (minimumDate && lastOfMonth < startOfDay(minimumDate)) return true;
    if (maximumDate && firstOfMonth > startOfDay(maximumDate)) return true;
    return false;
  };

  // ── Navigation ──────────────────────────────────────────
  const prevMonth = () => {
    if (cursorMonth === 0) {
      setCursorMonth(11);
      setCursorYear((y) => clampYear(y - 1, minimumDate, maximumDate));
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (cursorMonth === 11) {
      setCursorMonth(0);
      setCursorYear((y) => clampYear(y + 1, minimumDate, maximumDate));
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const pickDay = (day: number) => {
    if (isDayDisabled(day)) return;
    setSelected(new Date(cursorYear, cursorMonth, day));
  };

  const pickMonth = (m: number) => {
    if (isMonthDisabled(m)) return;
    setCursorMonth(m);
    setMonthPickerOpen(false);
    // In month-year mode, update the selected date directly
    if (mode === 'month-year') {
      setSelected(new Date(cursorYear, m, 1));
    }
  };

  const pickYear = (y: number) => {
    setCursorYear(y);
    setYearPickerOpen(false);
    if (mode === 'month-year') {
      setSelected(new Date(y, cursorMonth, 1));
    }
  };

  const jumpToToday = () => {
    const y = today.getFullYear();
    const m = today.getMonth();
    // Respect bounds
    if (
      (minimumDate && today < startOfDay(minimumDate)) ||
      (maximumDate && today > startOfDay(maximumDate))
    ) {
      return;
    }
    setCursorYear(y);
    setCursorMonth(m);
    if (mode === 'date') {
      setSelected(new Date(y, m, today.getDate()));
    } else {
      setSelected(new Date(y, m, 1));
    }
  };

  // ── Confirm ─────────────────────────────────────────────
  const canConfirm =
    mode === 'date'
      ? !!selected
      : !!selected; // month-year also needs a selection

  const confirm = () => {
    if (!selected) return;
    onConfirm(selected);
  };

  // ── Render helpers ──────────────────────────────────────
  const renderDayGrid = () => (
    <>
      {/* Weekday header */}
      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {WEEKDAYS.map((w, i) => (
          <View
            key={i}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}
          >
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 11, fontWeight: '600' }}
            >
              {w}
            </Text>
          </View>
        ))}
      </View>

      {/* Day cells */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((day, i) => {
          if (day === null) {
            return (
              <View
                key={`e-${i}`}
                style={{ width: '14.2857%', height: 40 }}
              />
            );
          }
          const disabled = isDayDisabled(day);
          const sel = isSameDay(selected, cursorYear, cursorMonth, day);
          const isToday = isSameDay(today, cursorYear, cursorMonth, day);

          return (
            <Pressable
              key={`d-${day}`}
              onPress={() => pickDay(day)}
              disabled={disabled}
              style={{
                width: '14.2857%',
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: sel ? colors.primary : 'transparent',
                  borderWidth: !sel && isToday ? 1 : 0,
                  borderColor: colors.primary,
                }}
              >
                <Text
                  variant="body"
                  style={{
                    fontSize: 13,
                    color: sel
                      ? '#FFFFFF'
                      : disabled
                        ? colors.textMuted
                        : colors.textPrimary,
                    opacity: disabled ? 0.4 : 1,
                    fontWeight: isToday ? '700' : '400',
                  }}
                >
                  {day}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );

  const renderMonthGrid = () => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm }}>
      {MONTHS_SHORT.map((m, i) => {
        const disabled = isMonthDisabled(i);
        const active = cursorMonth === i;
        return (
          <View
            key={m}
            style={{
              width: '33.3333%',
              padding: 4,
            }}
          >
            <Pressable
              onPress={() => pickMonth(i)}
              disabled={disabled}
              style={{
                paddingVertical: spacing.md,
                borderRadius: radius.md ?? 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active
                  ? colors.primary
                  : colors.surfaceMuted ?? `${colors.primary}0A`,
                opacity: disabled ? 0.35 : 1,
              }}
            >
              <Text
                variant="body"
                style={{
                  fontSize: 14,
                  fontWeight: active ? '700' : '500',
                  color: active ? '#FFFFFF' : colors.textPrimary,
                }}
              >
                {m}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );

  const renderYearList = () => (
    <FlatList
      data={yearList}
      keyExtractor={(y) => String(y)}
      style={{ maxHeight: 320 }}
      showsVerticalScrollIndicator={false}
      initialScrollIndex={Math.max(0, yearList.indexOf(cursorYear))}
      getItemLayout={(_, i) => ({ length: 48, offset: 48 * i, index: i })}
      renderItem={({ item: y }) => {
        const active = cursorYear === y;
        return (
          <Pressable
            onPress={() => pickYear(y)}
            style={{
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? `${colors.primary}14` : 'transparent',
              borderRadius: radius.md ?? 8,
              marginHorizontal: spacing.sm,
              marginBottom: 2,
            }}
          >
            <Text
              variant="body"
              style={{
                fontSize: 15,
                fontWeight: active ? '700' : '500',
                color: active ? colors.primary : colors.textPrimary,
              }}
            >
              {y}
            </Text>
          </Pressable>
        );
      }}
    />
  );

  // ── Main render ─────────────────────────────────────────
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <Pressable
          onPress={onClose}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'flex-end',
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingTop: spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingHorizontal: spacing.md,
            }}
          >
            {/* Handle */}
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
                alignSelf: 'center',
                marginBottom: spacing.md,
              }}
            />

            {/* Header row: title + Today shortcut */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: spacing.sm,
              }}
            >
              <Text variant="h3" style={{ fontSize: 17 }}>
                {title}
              </Text>
              <Pressable
                onPress={jumpToToday}
                hitSlop={8}
                style={{
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 4,
                  borderRadius: 12,
                  backgroundColor: `${colors.primary}12`,
                }}
              >
                <Text
                  variant="caption"
                  color="primary"
                  style={{ fontSize: 11, fontWeight: '600' }}
                >
                  Today
                </Text>
              </Pressable>
            </View>

            {/* Month + Year navigation */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: spacing.sm,
              }}
            >
              <Pressable
                onPress={prevMonth}
                hitSlop={8}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.surfaceMuted ?? `${colors.primary}0F`,
                }}
              >
                <Feather
                  name="chevron-left"
                  size={18}
                  color={colors.textPrimary}
                />
              </Pressable>

              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {/* Month button */}
                <Pressable
                  onPress={() => {
                    setMonthPickerOpen((v) => !v);
                    setYearPickerOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: spacing.sm + 2,
                    paddingVertical: 6,
                    borderRadius: radius.md ?? 8,
                    backgroundColor: monthPickerOpen
                      ? `${colors.primary}14`
                      : colors.surfaceMuted ?? `${colors.primary}0A`,
                  }}
                >
                  <Text variant="body" style={{ fontWeight: '600', fontSize: 14 }}>
                    {MONTHS_FULL[cursorMonth]}
                  </Text>
                  <Feather
                    name={monthPickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={colors.textMuted}
                  />
                </Pressable>

                {/* Year button */}
                <Pressable
                  onPress={() => {
                    setYearPickerOpen((v) => !v);
                    setMonthPickerOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: spacing.sm + 2,
                    paddingVertical: 6,
                    borderRadius: radius.md ?? 8,
                    backgroundColor: yearPickerOpen
                      ? `${colors.primary}14`
                      : colors.surfaceMuted ?? `${colors.primary}0A`,
                  }}
                >
                  <Text variant="body" style={{ fontWeight: '600', fontSize: 14 }}>
                    {cursorYear}
                  </Text>
                  <Feather
                    name={yearPickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>

              <Pressable
                onPress={nextMonth}
                hitSlop={8}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.surfaceMuted ?? `${colors.primary}0F`,
                }}
              >
                <Feather
                  name="chevron-right"
                  size={18}
                  color={colors.textPrimary}
                />
              </Pressable>
            </View>

            {/* Collapsible pickers OR day grid */}
            {yearPickerOpen ? (
              <View style={{ minHeight: 320 }}>{renderYearList()}</View>
            ) : monthPickerOpen || mode === 'month-year' ? (
              <ScrollView style={{ maxHeight: 320 }}>
                {renderMonthGrid()}
                {mode === 'month-year' && !monthPickerOpen && (
                  <>
                    <Text
                      variant="caption"
                      color="textMuted"
                      style={{
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        fontWeight: '600',
                        marginTop: spacing.sm,
                        marginBottom: spacing.xs,
                      }}
                    >
                      Year
                    </Text>
                    <View style={{ minHeight: 200 }}>{renderYearList()}</View>
                  </>
                )}
              </ScrollView>
            ) : (
              <ScrollView
                style={{ maxHeight: 320 }}
                showsVerticalScrollIndicator={false}
              >
                {renderDayGrid()}
              </ScrollView>
            )}

            {/* Selected summary */}
            {selected && (
              <View
                style={{
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.md ?? 8,
                  backgroundColor: `${colors.primary}0A`,
                  marginTop: spacing.sm,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                <Feather name="calendar" size={14} color={colors.primary} />
                <Text
                  variant="caption"
                  color="primary"
                  style={{ fontSize: 12, fontWeight: '600' }}
                >
                  {mode === 'date'
                    ? `${selected.getDate()} ${MONTHS_FULL[selected.getMonth()]} ${selected.getFullYear()}`
                    : `${MONTHS_FULL[selected.getMonth()]} ${selected.getFullYear()}`}
                </Text>
              </View>
            )}

            {/* Actions */}
            <Button
              label={confirmLabel}
              onPress={confirm}
              disabled={!canConfirm}
              size="md"
              style={{ marginTop: spacing.sm }}
            />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={onClose}
              size="sm"
              style={{ marginTop: spacing.xs }}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default DatePickerModal;