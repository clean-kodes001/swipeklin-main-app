// Cleaner/components/Inputs/DatePicker.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleProp,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import timeformatter from '../../utils/timeformatter';
import {
  parseDateOnly,
  formatDateOnly,
  parseTimeOnly,
} from '../../utils/dateOnly';

type PickerMode = 'date' | 'time';

interface Props {
  mode?: PickerMode;
  custom?: boolean;
  label?: string;
  placeholder?: string;
  borderError?: boolean;
  maximumDate?: Date;
  style?: StyleProp<ViewStyle>;
  hideError?: boolean;
  mt?: number;
  fullWidth?: boolean;
  disabled?: boolean;
  width?: number | string;
  value?: any;
  onChangeText?: (v: string) => void;
  error?: string;
}

const DatePicker: React.FC<Props> = ({
  mode = 'date',
  custom,
  label,
  placeholder,
  borderError,
  maximumDate,
  style,
  hideError,
  mt,
  fullWidth,
  disabled,
  width,
  value,
  onChangeText,
  error,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const resolve = useCallback(
    (v: any) => (mode === 'time' ? parseTimeOnly(v) : parseDateOnly(v)),
    [mode],
  );

  const [date, setDate] = useState<Date | null>(() => resolve(value));
  const [show, setShow] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(
    () => resolve(value) || new Date(),
  );

  useEffect(() => {
    setDate(resolve(value));
  }, [value, resolve]);

  const commit = (d: Date) => {
    onChangeText?.(
      mode === 'time' ? timeformatter(d, 'time24') : formatDateOnly(d),
    );
    setDate(d);
  };

  const onChange = (_e: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShow(false);
      if (_e?.type === 'set' && selectedDate) commit(selectedDate);
      return;
    }
    if (selectedDate) setTempDate(selectedDate);
  };

  const showDatePicker = () => {
    if (!show) setTempDate(date || new Date());
    setShow((p) => !p);
  };

  const confirmIosDate = () => {
    commit(tempDate);
    setShow(false);
  };

  const borderColor = borderError
    ? colors.danger
    : custom
    ? colors.primary
    : colors.border;

  // The root no longer forces a fixed width when a caller-provided `style`
  // is present. Otherwise, in a `flexDirection: 'row'` container where each
  // child is wrapped in `<View style={{ flex: 1 }}>`, the `width: '47%'`
  // would clamp the DatePicker to a fraction of its own half-screen slot.
  const computedWidth: ViewStyle['width'] = fullWidth
    ? '100%'
    : width !== undefined
    ? (width as any)
    : style
    ? undefined // let `flex: 1` (or whatever the caller passed) win
    : '47%';

  return (
    <View
      style={[
        {
          marginTop: mt ?? spacing.md,
          ...(computedWidth !== undefined ? { width: computedWidth } : {}),
        },
        // Caller style comes last so `flex: 1`, `width`, `margin`, etc. all win.
        style,
      ]}
    >
      {label ? (
        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}

      <TouchableOpacity
        disabled={disabled}
        onPress={showDatePicker}
        activeOpacity={0.8}
        style={{
          borderRadius: radius.md,
          height: 52,
          borderWidth: 1,
          borderColor,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          // Fill whatever the parent gives us (works whether the parent is
          // `<View flex:1>` or a bare screen row).
          alignSelf: 'stretch',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Text
          variant="body"
          color={date ? 'textPrimary' : 'textMuted'}
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {date
            ? mode === 'time'
              ? timeformatter(date, 'time_only')
              : formatDateOnly(date)
            : placeholder ?? ''}
        </Text>
      </TouchableOpacity>

      {!hideError && error ? (
        <Text
          variant="caption"
          color="danger"
          numberOfLines={2}
          style={{ marginTop: 4, marginLeft: 4 }}
        >
          {error}
        </Text>
      ) : null}

      {show && Platform.OS === 'ios' ? (
        <Modal
          transparent
          animationType="slide"
          visible
          onRequestClose={() => setShow(false)}
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              backgroundColor: colors.backdrop,
            }}
          >
            <Pressable style={{ flex: 1 }} onPress={() => setShow(false)} />
            <View
              style={{
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                paddingBottom: 24,
              }}
            >
              <TouchableOpacity
                onPress={confirmIosDate}
                style={{
                  alignSelf: 'flex-end',
                  paddingHorizontal: 20,
                  paddingVertical: 14,
                }}
              >
                <Text variant="body" weight="semibold" color="primary">
                  {t('common.close', { defaultValue: 'Close' })}
                </Text>
              </TouchableOpacity>
              <DateTimePicker
                textColor={colors.textPrimary}
                maximumDate={maximumDate}
                value={tempDate}
                mode={mode}
                is24Hour
                display="spinner"
                onChange={onChange}
                themeVariant={theme.isDark ? 'dark' : 'light'}
              />
            </View>
          </View>
        </Modal>
      ) : null}

      {show && Platform.OS === 'android' ? (
        <DateTimePicker
          maximumDate={maximumDate}
          value={date || new Date()}
          mode={mode}
          is24Hour
          display="spinner"
          onChange={onChange}
        />
      ) : null}
    </View>
  );
};

export default DatePicker;