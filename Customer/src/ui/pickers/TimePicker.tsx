// src/ui/pickers/TimePicker.tsx
import React, { useState } from 'react';
import { Pressable, ScrollView, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { Text } from '../Text';
import { Modal } from '../Modal';
import { Button } from '../Button';
import { AnalogClock } from './AnalogClock';
import { useAppTranslation } from '../../i18n';

export type TimeValue = { hour: number; minute: number; ampm: 'AM' | 'PM' } | null;

export interface TimePickerProps {
  value: TimeValue;
  onChange: (v: TimeValue) => void;
  label?: string;
  placeholder?: string;
  style?: ViewStyle;
  showWarning?: boolean;
}

export const TimePicker: React.FC<TimePickerProps> = ({
  value,
  onChange,
  label,
  placeholder,
  style,
  showWarning = false,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'clock' | 'input'>('clock');
  const [hour, setHour] = useState(value?.hour ?? 9);
  const [minute, setMinute] = useState(value?.minute ?? 0);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(value?.ampm ?? 'AM');

  const display = value
    ? `${String(value.hour).padStart(2, '0')}:${String(value.minute).padStart(2, '0')} ${value.ampm}`
    : placeholder || '--:-- --';

  const confirm = () => {
    onChange({ hour, minute, ampm });
    setOpen(false);
  };

  // Clear the selected time (from trigger or modal)
  const clearSelection = () => {
    onChange(null);
  };

  const quickPicks = ['8:00 AM', '9:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM'];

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

        <Feather name="clock" size={18} color={colors.textMuted} />
      </Pressable>

      {/* ── Modal ───────────────────────────────────────── */}
      <Modal statusBarTranslucent visible={open} onClose={() => setOpen(false)} variant="sheet">
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.md,
          }}
        >
          <View style={{ width: 60 }} />
          <Text variant="h3" align="center">
            {t('pickers.time.title')}
          </Text>
          {/* Clear button in modal — shown only when a value is set */}
          {value ? (
            <Pressable
              onPress={clearSelection}
              hitSlop={8}
              style={{ width: 60, alignItems: 'flex-end' }}
            >
              <Text
                variant="bodySmall"
                color="primary"
                style={{ fontSize: 13, fontWeight: '600' }}
              >
                {t('common.clear')}
              </Text>
            </Pressable>
          ) : (
            <View style={{ width: 60 }} />
          )}
        </View>

        {/* Mode toggle */}
        <View
          style={{
            flexDirection: 'row',
            alignSelf: 'center',
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.pill,
            padding: 4,
            marginBottom: spacing.md,
          }}
        >
          {(['clock', 'input'] as const).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={{
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.xs + 2,
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.surface : 'transparent',
                }}
              >
                <Text variant="label" color={active ? 'primary' : 'textSecondary'}>
                  {m === 'clock' ? t('pickers.time.clock_mode') : t('pickers.time.input_mode')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
          {mode === 'clock' && (
            <AnalogClock
              size={240}
              hour={hour}
              minute={minute}
              ampm={ampm}
              showDigital
              onChangeHour={setHour}
              onChangeMinute={setMinute}
              onChangeAmpm={setAmpm}
            />
          )}

          {mode === 'input' && (
            <View style={{ paddingHorizontal: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color="textMuted">
                    {t('pickers.time.hour')}
                  </Text>
                  <HourMinuteStepper value={hour} min={1} max={12} onChange={setHour} />
                </View>
                <Text variant="h2" style={{ marginTop: 16 }}>
                  :
                </Text>
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color="textMuted">
                    {t('pickers.time.minute')}
                  </Text>
                  <HourMinuteStepper value={minute} min={0} max={59} onChange={setMinute} />
                </View>
                <View
                  style={{
                    backgroundColor: colors.surfaceMuted,
                    borderRadius: radius.md,
                    padding: 4,
                    marginTop: 16,
                  }}
                >
                  {(['AM', 'PM'] as const).map((v) => {
                    const active = ampm === v;
                    return (
                      <Pressable
                        key={v}
                        onPress={() => setAmpm(v)}
                        style={{
                          paddingHorizontal: spacing.md,
                          paddingVertical: 6,
                          borderRadius: radius.sm,
                          backgroundColor: active ? colors.primary : 'transparent',
                        }}
                      >
                        <Text variant="caption" color={active ? 'textOnPrimary' : 'textSecondary'}>
                          {v}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Text
                variant="label"
                color="textSecondary"
                style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}
              >
                {t('pickers.time.quick_picks')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {quickPicks.map((tick) => {
                  const [hm, mer] = tick.split(' ');
                  const [h, m] = hm.split(':').map((n) => parseInt(n, 10));
                  const active = hour === h && minute === m && ampm === (mer as 'AM' | 'PM');
                  return (
                    <Pressable
                      key={tick}
                      onPress={() => {
                        setHour(h);
                        setMinute(m);
                        setAmpm(mer as 'AM' | 'PM');
                      }}
                      style={{
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.surface,
                      }}
                    >
                      <Text variant="label" color={active ? 'primary' : 'textSecondary'}>
                        {tick}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {showWarning && (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.sm,
                alignItems: 'flex-start',
                backgroundColor: colors.dangerSoft,
                padding: spacing.md,
                borderRadius: radius.md,
                marginTop: spacing.lg,
              }}
            >
              <Feather name="info" size={16} color={colors.danger} />
              <Text variant="bodySmall" color="danger" style={{ flex: 1 }}>
                {t('pickers.time.warning_advance')}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={{ marginTop: spacing.md }}>
          <Button label={t('pickers.time.confirm')} onPress={confirm} size="lg" />
        </View>
      </Modal>
    </>
  );
};

// Small internal stepper
const HourMinuteStepper: React.FC<{
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}> = ({ value, min, max, onChange }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.sm,
        justifyContent: 'space-between',
      }}
    >
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name="minus" size={16} color={colors.primary} />
      </Pressable>
      <Text variant="title">{String(value).padStart(2, '0')}</Text>
      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name="plus" size={16} color={colors.primary} />
      </Pressable>
    </View>
  );
};

export default TimePicker;