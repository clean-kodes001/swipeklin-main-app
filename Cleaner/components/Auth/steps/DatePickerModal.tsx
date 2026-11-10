// Cleaner/components/Auth/steps/DatePickerModal.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Modal, Text, Button } from '../../../ui';
import { useTheme } from '@theme';

type PickerMode = 'date' | 'month-year';

interface Props {
  visible: boolean;
  value: Date | null;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  title?: string;
  mode?: PickerMode;
  confirmLabel?: string;
}

const MONTH_KEYS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const WEEKDAY_KEYS = ['sun','mon','tue','wed','thu','fri','sat'];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const isSameDay = (a: Date | null, y: number, m: number, d: number) =>
  !!a && a.getFullYear() === y && a.getMonth() === m && a.getDate() === d;
const clampYear = (y: number, min?: Date, max?: Date) => {
  const minY = min?.getFullYear() ?? 1900;
  const maxY = max?.getFullYear() ?? new Date().getFullYear() + 10;
  return Math.max(minY, Math.min(y, maxY));
};

const DatePickerModal: React.FC<Props> = ({
  visible, value, onClose, onConfirm, minimumDate, maximumDate, title, mode = 'date', confirmLabel,
}) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;
  const today = useMemo(() => new Date(), []);

  const [cursorYear, setCursorYear] = useState((value ?? today).getFullYear());
  const [cursorMonth, setCursorMonth] = useState((value ?? today).getMonth());
  const [selected, setSelected] = useState<Date | null>(value);

  useEffect(() => {
    if (visible) {
      const d = value ?? today;
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
      setSelected(value);
    }
  }, [visible, value, today]);

  const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
  const firstWeekday = new Date(cursorYear, cursorMonth, 1).getDay();

  const cells = useMemo(() => {
    const arr: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [firstWeekday, daysInMonth]);

  const isDayDisabled = (day: number) => {
    const d = new Date(cursorYear, cursorMonth, day);
    if (minimumDate && startOfDay(d) < startOfDay(minimumDate)) return true;
    if (maximumDate && startOfDay(d) > startOfDay(maximumDate)) return true;
    return false;
  };

  const prevMonth = () => {
    if (cursorMonth === 0) {
      setCursorMonth(11);
      setCursorYear(y => clampYear(y - 1, minimumDate, maximumDate));
    } else setCursorMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (cursorMonth === 11) {
      setCursorMonth(0);
      setCursorYear(y => clampYear(y + 1, minimumDate, maximumDate));
    } else setCursorMonth(m => m + 1);
  };

  const monthLabel = (i: number) =>
    t(`months.${MONTH_KEYS[i]}`, { defaultValue: MONTH_KEYS[i].charAt(0).toUpperCase() + MONTH_KEYS[i].slice(1) });
  const weekdayLabel = (i: number) =>
    t(`weekdays_short.${WEEKDAY_KEYS[i]}`, { defaultValue: ['S','M','T','W','T','F','S'][i] });

  return (
    <Modal visible={visible} onClose={onClose} variant="sheet">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
        <Text variant="h3">{title ?? t('date_picker.select_date', { defaultValue: 'Select date' })}</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm }}>
        <Pressable onPress={prevMonth} hitSlop={8} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted }}>
          <Feather name="chevron-left" size={18} color={colors.textPrimary} />
        </Pressable>
        <Text variant="body" weight="semibold">{monthLabel(cursorMonth)} {cursorYear}</Text>
        <Pressable onPress={nextMonth} hitSlop={8} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted }}>
          <Feather name="chevron-right" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {WEEKDAY_KEYS.map((_, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
            <Text variant="caption" color="textMuted" style={{ fontWeight: '600' }}>{weekdayLabel(i)}</Text>
          </View>
        ))}
      </View>

      <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((day, i) => {
            if (day === null) return <View key={`e-${i}`} style={{ width: '14.2857%', height: 40 }} />;
            const disabled = isDayDisabled(day);
            const sel = isSameDay(selected, cursorYear, cursorMonth, day);
            return (
              <Pressable
                key={`d-${day}`}
                onPress={() => !disabled && setSelected(new Date(cursorYear, cursorMonth, day))}
                disabled={disabled}
                style={{ width: '14.2857%', height: 40, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.primary : 'transparent' }}>
                  <Text variant="body" color={sel ? 'textInverse' : disabled ? 'textMuted' : 'textPrimary'} style={{ fontSize: 13 }}>
                    {day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Button
        label={confirmLabel ?? t('date_picker.confirm', { defaultValue: 'Confirm' })}
        onPress={() => selected && onConfirm(selected)}
        disabled={!selected}
        size="md"
        fullWidth
        style={{ marginTop: spacing.md }}
      />
      <Button
        label={t('common.cancel', { defaultValue: 'Cancel' })}
        variant="ghost"
        onPress={onClose}
        size="sm"
        fullWidth
        style={{ marginTop: spacing.xs }}
      />
    </Modal>
  );
};

export default DatePickerModal;