// src/ui/pickers/CalendarPicker.tsx
import React, { useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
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
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius, shadows } = theme;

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

  const formatDate = (day: number) => {
    const weekday = weekdayFull[new Date(year, month, day).getDay()];
    return `${weekday}, ${day} ${DEFAULT_MONTHS_SHORT[month]} ${year}`;
  };

  return (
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
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.lg,
        }}
      >
        <Text variant="title">
          {monthNames[month]} {year}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {[goPrev, goNext].map((fn, i) => (
            <TouchableOpacity
              key={i}
              onPress={fn}
              activeOpacity={0.7}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.surfaceMuted,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Feather
                name={i === 0 ? 'chevron-left' : 'chevron-right'}
                size={18}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          ))}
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
          return (
            <TouchableOpacity
              key={cell.key}
              disabled={!cell.inMonth}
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
                    isSelected ? 'textOnPrimary' : cell.inMonth ? 'textPrimary' : 'textMuted'
                  }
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
  );
};

export default CalendarPicker;