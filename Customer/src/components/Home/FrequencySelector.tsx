// src/components/Home/FrequencySelector.tsx
import React, { useState } from 'react';
import { View, Modal, Pressable, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Divider } from '../../ui';

export type FrequencyKind = 'one_time' | 'recurring' | 'custom';
export type RecurringInterval =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual';

export interface FrequencyValue {
  kind: FrequencyKind;
  interval?: RecurringInterval;
  customDate?: Date | null;
}

interface Props {
  value: FrequencyValue;
  onChange: (v: FrequencyValue) => void;
  /** Called when user needs to pick date/time for the chosen frequency */
  onPickSchedule?: (kind: FrequencyKind) => void;
}

const RECURRING_INTERVALS: { key: RecurringInterval; label: string; hint: string }[] = [
  { key: 'daily', label: 'Daily', hint: 'Every day' },
  { key: 'weekly', label: 'Weekly', hint: 'Every week' },
  { key: 'biweekly', label: 'Bi-weekly', hint: 'Every 2 weeks' },
  { key: 'monthly', label: 'Monthly', hint: 'Every month' },
  { key: 'quarterly', label: 'Quarterly', hint: 'Every 3 months' },
  { key: 'semiannual', label: 'Semi-annual', hint: 'Every 6 months' },
  { key: 'annual', label: 'Annual', hint: 'Every year' },
];

const KIND_OPTIONS: { key: FrequencyKind; label: string; description: string; icon: any }[] = [
  {
    key: 'one_time',
    label: 'One time',
    description: 'A single clean, no commitment',
    icon: 'calendar',
  },
  {
    key: 'recurring',
    label: 'Recurring',
    description: 'Automatic repeated cleanings',
    icon: 'repeat',
  },
  {
    key: 'custom',
    label: 'Custom',
    description: 'Pick specific dates & times',
    icon: 'sliders',
  },
];

export const FrequencySelector: React.FC<Props> = ({
  value,
  onChange,
  onPickSchedule,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const [kindOpen, setKindOpen] = useState(false);
  const [intervalOpen, setIntervalOpen] = useState(false);

  const activeKindLabel =
    KIND_OPTIONS.find((o) => o.key === value.kind)?.label ?? 'Select';
  const activeIntervalLabel =
    RECURRING_INTERVALS.find((i) => i.key === value.interval)?.label ?? null;

  const pickKind = (kind: FrequencyKind) => {
    setKindOpen(false);
    onChange({ kind, interval: kind === 'recurring' ? value.interval : undefined });
    // Let parent open the schedule picker after kind is chosen
    setTimeout(() => onPickSchedule?.(kind), 250);
  };

  const pickInterval = (interval: RecurringInterval) => {
    setIntervalOpen(false);
    onChange({ ...value, interval });
    setTimeout(() => onPickSchedule?.(value.kind), 250);
  };

  return (
    <>
      {/* ── Row: kind selector ─────────────────────────── */}
      <Pressable
        onPress={() => setKindOpen(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: spacing.sm + 2,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
          gap: spacing.sm,
        }}
      >
        <Feather name="repeat" size={15} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textMuted" style={{ fontSize: 10 }}>
            Frequency
          </Text>
          <Text
            variant="bodySmall"
            style={{ fontSize: 13, fontWeight: '600', marginTop: 1 }}
          >
            {activeKindLabel}
            {value.kind === 'recurring' && activeIntervalLabel
              ? ` · ${activeIntervalLabel}`
              : ''}
          </Text>
        </View>
        <Feather name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>

      {/* ── Kind modal ──────────────────────────────────── */}
      <Modal
        visible={kindOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setKindOpen(false)}
      >
        <Pressable
          onPress={() => setKindOpen(false)}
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
              paddingBottom: spacing.lg,
              paddingHorizontal: spacing.md,
            }}
          >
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
            <Text
              variant="h3"
              style={{ fontSize: 16, marginBottom: spacing.sm }}
            >
              Cleaning frequency
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 12, marginBottom: spacing.md }}
            >
              How often would you like us to clean?
            </Text>

            <View style={{ gap: spacing.sm }}>
              {KIND_OPTIONS.map((opt) => {
                const active = value.kind === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => pickKind(opt.key)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: spacing.sm + 2,
                      paddingHorizontal: spacing.md,
                      borderRadius: radius.md,
                      backgroundColor: active
                        ? `${colors.primary}12`
                        : colors.surfaceMuted ?? `${colors.primary}06`,
                      gap: spacing.sm,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: active
                          ? colors.primary
                          : `${colors.primary}14`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather
                        name={opt.icon}
                        size={14}
                        color={active ? '#FFFFFF' : colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        variant="bodySmall"
                        style={{ fontSize: 13, fontWeight: '600' }}
                      >
                        {opt.label}
                      </Text>
                      <Text
                        variant="caption"
                        color="textMuted"
                        style={{ fontSize: 11, marginTop: 1 }}
                      >
                        {opt.description}
                      </Text>
                    </View>
                    {active && (
                      <Feather name="check" size={16} color={colors.primary} />
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* Recurring → show interval dropdown link */}
            {value.kind === 'recurring' && (
              <Pressable
                onPress={() => {
                  setKindOpen(false);
                  setIntervalOpen(true);
                }}
                style={{
                  marginTop: spacing.sm,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: `${colors.primary}10`,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                <Feather name="clock" size={14} color={colors.primary} />
                <Text
                  variant="bodySmall"
                  color="primary"
                  style={{ fontSize: 12, fontWeight: '600', flex: 1 }}
                >
                  {activeIntervalLabel
                    ? `Repeats ${activeIntervalLabel.toLowerCase()}`
                    : 'Choose how often'}
                </Text>
                <Feather name="chevron-right" size={14} color={colors.primary} />
              </Pressable>
            )}

            <Button
              label="Cancel"
              variant="ghost"
              size="sm"
              onPress={() => setKindOpen(false)}
              style={{ marginTop: spacing.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Recurring interval modal ───────────────────── */}
      <Modal
        visible={intervalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIntervalOpen(false)}
      >
        <Pressable
          onPress={() => setIntervalOpen(false)}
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
              paddingBottom: spacing.lg,
              paddingHorizontal: spacing.md,
              maxHeight: '80%',
            }}
          >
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
            <Text
              variant="h3"
              style={{ fontSize: 16, marginBottom: spacing.sm }}
            >
              How often?
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 12, marginBottom: spacing.md }}
            >
              Choose your cleaning schedule
            </Text>

            <ScrollView
              style={{ maxHeight: 400 }}
              showsVerticalScrollIndicator={false}
            >
              {RECURRING_INTERVALS.map((opt, i, arr) => {
                const active = value.interval === opt.key;
                return (
                  <View key={opt.key}>
                    <Pressable
                      onPress={() => pickInterval(opt.key)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: spacing.sm + 2,
                        gap: spacing.sm,
                      }}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 1.5,
                          borderColor: active
                            ? colors.primary
                            : colors.textMuted,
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
                          style={{ fontSize: 13, fontWeight: '600' }}
                        >
                          {opt.label}
                        </Text>
                        <Text
                          variant="caption"
                          color="textMuted"
                          style={{ fontSize: 11, marginTop: 1 }}
                        >
                          {opt.hint}
                        </Text>
                      </View>
                    </Pressable>
                    {i < arr.length - 1 && <Divider />}
                  </View>
                );
              })}
            </ScrollView>

            <Button
              label="Done"
              onPress={() => setIntervalOpen(false)}
              size="md"
              style={{ marginTop: spacing.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default FrequencySelector;