// src/ui/pickers/CalendarPicker.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, TouchableOpacity, Modal, ScrollView, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { Text } from '../Text';

interface CalendarPickerProps {
  month: number; // 0 = Jan, 11 = Dec
  year: number;
  selectedDay: number | null;
  onSelectDay: (day: number, formatted: string) => void;
  onChangeMonth: (month: number, year: number) => void;
  onClear?: () => void;
  monthNames?: string[];
  weekdayShort?: string[];
  weekdayFull?: string[];
  minYear?: number;
  maxYear?: number;
  /** Minimum age in years. When set, dates that would make the user younger
   *  than this age are disabled AND the visible month/year is clamped. */
  minAge?: number;
}

const DEFAULT_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DEFAULT_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const DEFAULT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEFAULT_WEEKDAYS_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const daysInMonth = (month: number, year: number) =>
  new Date(year, month + 1, 0).getDate();

const firstWeekdayOffset = (month: number, year: number) => {
  const jsDay = new Date(year, month, 1).getDay();
  return (jsDay + 6) % 7;
};

/**
 * Returns the LATEST date (inclusive) the user may select to satisfy
 * `minAge`. E.g. on 2026-11-03 with minAge=18 → 2008-11-03.
 */
const latestAllowedDate = (minAge: number): Date => {
  const now = new Date();
  return new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
};

export const CalendarPicker: React.FC<CalendarPickerProps> = ({
  month,
  year,
  selectedDay,
  onSelectDay,
  onChangeMonth,
  onClear,
  monthNames = DEFAULT_MONTHS,
  weekdayShort = DEFAULT_WEEKDAYS,
  weekdayFull = DEFAULT_WEEKDAYS_FULL,
  minYear = 1930,
  maxYear,
  minAge,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius, shadows } = theme;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);
  const yearScrollRef = useRef<ScrollView | null>(null);

  const today = new Date();
  const userMaxYear = maxYear ?? today.getFullYear();

  const maxAllowedDate = useMemo(
    () => (minAge != null ? latestAllowedDate(minAge) : null),
    [minAge],
  );

  // Hard upper bound for the year — the LATEST year the user may select.
  const effectiveMaxYear = maxAllowedDate
    ? Math.min(userMaxYear, maxAllowedDate.getFullYear())
    : userMaxYear;

  // Hard upper bound for the MONTH (only matters within effectiveMaxYear).
  const capMonth =
    maxAllowedDate && maxAllowedDate.getFullYear() === effectiveMaxYear
      ? maxAllowedDate.getMonth()
      : 11;

  /**
   * If the parent is showing a month/year ABOVE the cap (very common when
   * the form was initialised with today's date and no DOB), nudge the parent
   * back to the latest allowed month/year. This is the fix that stops the
   * calendar from ever displaying e.g. November 2026.
   */
  useEffect(() => {
    if (!maxAllowedDate) return;
    if (
      year > effectiveMaxYear ||
      (year === effectiveMaxYear && month > capMonth)
    ) {
      onChangeMonth(capMonth, effectiveMaxYear);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, effectiveMaxYear, capMonth, maxAllowedDate]);

  const isDayDisabled = (m: number, y: number, d: number): boolean => {
    if (!maxAllowedDate) return false;
    const candDay = new Date(y, m, d);
    const capDay = new Date(
      maxAllowedDate.getFullYear(),
      maxAllowedDate.getMonth(),
      maxAllowedDate.getDate(),
    );
    return candDay.getTime() > capDay.getTime();
  };

  const cells = useMemo(() => {
    const total = daysInMonth(month, year);
    const offset = firstWeekdayOffset(month, year);

    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const prevTotal = daysInMonth(prevMonth, prevYear);

    const list: { day: number; inMonth: boolean; key: string }[] = [];
    for (let i = offset - 1; i >= 0; i--) {
      const d = prevTotal - i;
      list.push({ day: d, inMonth: false, key: `p-${d}` });
    }
    for (let d = 1; d <= total; d++) {
      list.push({ day: d, inMonth: true, key: `c-${d}` });
    }
    let nextDay = 1;
    while (list.length < 42) {
      list.push({ day: nextDay, inMonth: false, key: `n-${nextDay}` });
      nextDay++;
    }
    return list;
  }, [month, year]);

  const goPrev = () =>
    month === 0 ? onChangeMonth(11, year - 1) : onChangeMonth(month - 1, year);

  const goNext = () =>
    month === 11 ? onChangeMonth(0, year + 1) : onChangeMonth(month + 1, year);

  // Block Next when the next month would push past the cap.
  const isNextDisabled = useMemo(() => {
    if (!maxAllowedDate) return false;
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const nextFirst = new Date(nextYear, nextMonth, 1);
    const capFirst = new Date(
      maxAllowedDate.getFullYear(),
      maxAllowedDate.getMonth(),
      1,
    );
    return nextFirst.getTime() > capFirst.getTime();
  }, [month, year, maxAllowedDate]);

  // Block Prev when it would go before minYear.
  const isPrevDisabled = useMemo(() => {
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    return prevYear < minYear;
  }, [month, year, minYear]);

  const formatDate = (day: number) => {
    const weekday = weekdayFull[new Date(year, month, day).getDay()];
    return `${weekday}, ${day} ${DEFAULT_MONTHS_SHORT[month]} ${year}`;
  };

  const openPicker = () => {
    // Clamp pickerYear so the modal never seeds with an out-of-range year.
    const seed = Math.min(year, effectiveMaxYear);
    setPickerYear(Math.max(minYear, seed));
    setPickerOpen(true);
  };

  const pickMonth = (m: number) => {
    onChangeMonth(m, pickerYear);
    setPickerOpen(false);
  };

  const pickYear = (y: number) => {
    setPickerYear(y);
  };

  // Years: newest first, but never above effectiveMaxYear.
  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = effectiveMaxYear; y >= minYear; y--) arr.push(y);
    return arr;
  }, [minYear, effectiveMaxYear]);

  // Auto-scroll the year pill row to pickerYear when the modal opens.
  useEffect(() => {
    if (!pickerOpen) return;
    const idx = years.indexOf(pickerYear);
    if (idx < 0) return;
    // Approx: each pill ~64px wide with gap. Scroll after the layout pass.
    const approxOffset = Math.max(0, idx * 64 - 64);
    const t = setTimeout(() => {
      yearScrollRef.current?.scrollTo({ x: approxOffset, animated: false });
    }, 0);
    return () => clearTimeout(t);
  }, [pickerOpen, pickerYear, years]);

  const isMonthDisabledInPicker = (idx: number): boolean => {
    if (!maxAllowedDate) return false;
    if (pickerYear < maxAllowedDate.getFullYear()) return false;
    if (pickerYear > maxAllowedDate.getFullYear()) return true;
    return idx > maxAllowedDate.getMonth();
  };

  return (
    <>
      <View
        style={{
          width: '100%',
          backgroundColor: colors.surface,
          padding: spacing.lg,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          ...shadows.xs,
        }}
      >
        {/* Header — tap the title to open month/year grid */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: spacing.lg,
          }}
        >
          <TouchableOpacity
            onPress={openPicker}
            activeOpacity={0.7}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
          >
            <Text variant="title">
              {monthNames[month]} {year}
            </Text>
            <Feather name="chevron-down" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {/* Prev */}
            <TouchableOpacity
              onPress={goPrev}
              activeOpacity={0.7}
              disabled={isPrevDisabled}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.surfaceMuted,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: isPrevDisabled ? 0.35 : 1,
              }}
            >
              <Feather name="chevron-left" size={18} color={colors.textPrimary} />
            </TouchableOpacity>

            {/* Next — disabled past the cap */}
            <TouchableOpacity
              onPress={goNext}
              activeOpacity={0.7}
              disabled={isNextDisabled}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.surfaceMuted,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: isNextDisabled ? 0.35 : 1,
              }}
            >
              <Feather name="chevron-right" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Weekday headers */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm }}>
          {weekdayShort.map((day) => (
            <Text
              key={day}
              variant="caption"
              color="textMuted"
              align="center"
              style={{ width: `${100 / 7}%`, marginBottom: spacing.sm }}
            >
              {day}
            </Text>
          ))}
        </View>

        {/* Day cells */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((cell) => {
            const isSelected = cell.inMonth && selectedDay === cell.day;
            const disabled =
              !cell.inMonth || isDayDisabled(month, year, cell.day);
            return (
              <TouchableOpacity
                key={cell.key}
                disabled={disabled}
                onPress={() => onSelectDay(cell.day, formatDate(cell.day))}
                activeOpacity={0.7}
                style={{
                  width: `${100 / 7}%`,
                  height: 44,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginVertical: 2,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: isSelected ? colors.primary : 'transparent',
                  }}
                >
                  <Text
                    variant="bodySmall"
                    color={
                      isSelected
                        ? 'textOnPrimary'
                        : disabled
                        ? 'textMuted'
                        : 'textPrimary'
                    }
                    style={{ opacity: disabled && !isSelected ? 0.35 : 1 }}
                  >
                    {cell.day}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected banner */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
            marginTop: spacing.sm,
            marginBottom: spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Feather name="calendar" size={18} color={colors.primary} />
            <View>
              <Text variant="caption" color="textMuted">
                SELECTED DATE
              </Text>
              <Text variant="bodySmall">
                {selectedDay ? formatDate(selectedDay) : 'No date selected'}
              </Text>
            </View>
          </View>
          {onClear && (
            <TouchableOpacity onPress={onClear}>
              <Text variant="bodySmall" color="primary">
                Clear
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Month / year grid modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          onPress={() => setPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: spacing.lg,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 420,
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              padding: spacing.lg,
            }}
          >
            <Text variant="title" style={{ marginBottom: spacing.md }}>
              Jump to
            </Text>

            {/* Year picker row: Prev / selected year / Next */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: spacing.md,
              }}
            >
              <TouchableOpacity
                onPress={() => setPickerYear(y => Math.max(minYear, y - 1))}
                disabled={pickerYear <= minYear}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.surfaceMuted,
                  justifyContent: 'center',
                  alignItems: 'center',
                  opacity: pickerYear <= minYear ? 0.35 : 1,
                }}
              >
                <Feather name="chevron-left" size={18} color={colors.textPrimary} />
              </TouchableOpacity>

              <Text variant="title">{pickerYear}</Text>

              <TouchableOpacity
                onPress={() =>
                  setPickerYear(y => Math.min(effectiveMaxYear, y + 1))
                }
                disabled={pickerYear >= effectiveMaxYear}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.surfaceMuted,
                  justifyContent: 'center',
                  alignItems: 'center',
                  opacity: pickerYear >= effectiveMaxYear ? 0.35 : 1,
                }}
              >
                <Feather name="chevron-right" size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Year horizontal scroll for fast jumps */}
            <ScrollView
              ref={yearScrollRef as any}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs, paddingVertical: spacing.xs }}
              style={{ marginBottom: spacing.md }}
            >
              {years.map(y => {
                const active = y === pickerYear;
                return (
                  <TouchableOpacity
                    key={y}
                    onPress={() => pickYear(y)}
                    style={{
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                      borderRadius: radius.full ?? 999,
                      backgroundColor: active ? colors.primary : colors.surfaceMuted,
                    }}
                  >
                    <Text
                      variant="bodySmall"
                      color={active ? 'textOnPrimary' : 'textPrimary'}
                      style={{ fontWeight: active ? '700' : '500' }}
                    >
                      {y}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Month grid */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.xs,
              }}
            >
              {monthNames.map((name, idx) => {
                const active = idx === month && pickerYear === year;
                const disabled = isMonthDisabledInPicker(idx);
                return (
                  <TouchableOpacity
                    key={name}
                    onPress={() => pickMonth(idx)}
                    disabled={disabled}
                    style={{
                      width: '31%',
                      paddingVertical: spacing.md,
                      borderRadius: radius.md,
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceMuted,
                      alignItems: 'center',
                      marginBottom: spacing.xs,
                      opacity: disabled ? 0.35 : 1,
                    }}
                  >
                    <Text
                      variant="bodySmall"
                      color={active ? 'textOnPrimary' : 'textPrimary'}
                      style={{ fontWeight: active ? '700' : '500' }}
                    >
                      {name.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => setPickerOpen(false)}
              style={{
                marginTop: spacing.md,
                paddingVertical: spacing.md,
                alignItems: 'center',
              }}
            >
              <Text variant="bodySmall" color="textMuted">
                Cancel
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default CalendarPicker;