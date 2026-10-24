// src/ui/pickers/DatePicker.tsx
import React, { useState } from 'react';
import { Pressable, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { Text } from '../Text';
import { Modal } from '../Modal';
import { Button } from '../Button';
import { CalendarPicker } from './CalendarPicker';
import { useAppTranslation } from '../../i18n';

export interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date | null) => void;
  label?: string;
  placeholder?: string;
  style?: ViewStyle;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  label,
  placeholder,
  style,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value?.getMonth() ?? new Date().getMonth());
  const [year, setYear] = useState(value?.getFullYear() ?? new Date().getFullYear());
  const [day, setDay] = useState<number | null>(value?.getDate() ?? null);

  const display = value
    ? value.toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : placeholder || t('pickers.date.no_selection');

  const confirm = () => {
    if (day) onChange(new Date(year, month, day));
    setOpen(false);
  };

  // Clear the selected date entirely (from trigger or modal)
  const clearSelection = () => {
    setDay(null);
    onChange(null);
  };

  return (
    <>
      {label && (
        <Text variant="label" color="textSecondary" style={{ marginBottom: spacing.xs }}>
          {label}
        </Text>
      )}

      {/* ── Trigger ─────────────────────────────────────── */}
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          height: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          ...style,
        }}
      >
        <Text
          variant="body"
          color={value ? 'textPrimary' : 'textMuted'}
          numberOfLines={1}
          style={{ flex: 1, marginRight: spacing.sm }}
        >
          {display}
        </Text>

        {/* Clear button — only when a value is set */}
        {value && (
          <Pressable
            onPress={clearSelection}
            hitSlop={8}
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: `${colors.textMuted}20`,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: spacing.sm,
            }}
          >
            <Feather name="x" size={14} color={colors.textSecondary} />
          </Pressable>
        )}

        <Feather name="calendar" size={18} color={colors.textMuted} />
      </Pressable>

      {/* ── Modal ───────────────────────────────────────── */}
      <Modal statusBarTranslucent visible={open} onClose={() => setOpen(false)} variant="sheet">
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.lg,
          }}
        >
          <View style={{ width: 60 }} />
          <Text variant="h3" align="center">
            {t('pickers.date.title')}
          </Text>
          {/* Clear button in modal — shown only when day is selected */}
          {day ? (
            <Pressable onPress={clearSelection} hitSlop={8} style={{ width: 60, alignItems: 'flex-end' }}>
              <Text variant="bodySmall" color="primary" style={{ fontSize: 13, fontWeight: '600' }}>
                {t('common.clear')}
              </Text>
            </Pressable>
          ) : (
            <View style={{ width: 60 }} />
          )}
        </View>

        <CalendarPicker
          month={month}
          year={year}
          selectedDay={day}
          onChangeMonth={(m, y) => {
            setMonth(m);
            setYear(y);
          }}
          onSelectDay={(d) => setDay(d)}
          onClear={() => setDay(null)}
        />

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              label={t('common.cancel')}
              variant="outline"
              onPress={() => setOpen(false)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={t('common.confirm')} onPress={confirm} disabled={!day} />
          </View>
        </View>
      </Modal>
    </>
  );
};

export default DatePicker;