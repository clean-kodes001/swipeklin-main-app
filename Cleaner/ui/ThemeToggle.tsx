// Cleaner/ui/ThemeToggle.tsx
import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ThemeMode, useTheme } from '@theme';
import { Text } from './Text';
import { Modal } from './Modal';

interface Props {
  style?: StyleProp<ViewStyle>;
  /** Optional label above the trigger row (used when there's no surrounding row) */
  label?: string;
}

const OPTIONS: {
  key: Extract<ThemeMode, 'light' | 'dark'>;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
  {
    key: 'light',
    label: 'Light',
    description: 'Always use the light theme',
    icon: 'sun',
  },
  {
    key: 'dark',
    label: 'Dark',
    description: 'Always use the dark theme',
    icon: 'moon',
  },
];

export const ThemeToggle: React.FC<Props> = ({ style, label }) => {
  const { theme, mode, resolvedMode, setMode } = useTheme();
  const [open, setOpen] = useState(false);

  // Current effective choice — collapses 'system' to whatever is being shown
  const activeKey: 'light' | 'dark' = mode === 'system' ? resolvedMode : mode;
  const currentLabel = activeKey === 'dark' ? 'Dark' : 'Light';
  const currentIcon = activeKey === 'dark' ? 'moon' : 'sun';

  const handleSelect = (next: 'light' | 'dark') => {
    setMode(next);
    setOpen(false);
  };

  return (
    <View style={style}>
      

      <TouchableOpacity
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text variant="body" weight="medium">
                      {label}
          </Text>
          <Text variant="caption" color="textMuted" style={{ marginTop: 1 }}>
            {currentLabel}
          </Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Feather
            name={currentIcon}
            size={15}
            color={theme.colors.primary}
          />
          <Feather
            name="chevron-right"
            size={18}
            color={theme.colors.textMuted}
          />
        </View>
      </TouchableOpacity>

      <Modal
        visible={open}
        onClose={() => setOpen(false)}
        variant="sheet"
      >
        <View style={{ paddingTop: 4 }}>
          <Text variant="h3" weight="medium" style={{ marginBottom: 4 }}>
            Appearance
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginBottom: 16 }}
          >
            Choose how SwipeKlin looks on this device.
          </Text>

          {OPTIONS.map(opt => {
            const active = activeKey === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => handleSelect(opt.key)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderRadius: theme.radius.md,
                  marginBottom: 8,
                  backgroundColor: active
                    ? theme.colors.primarySoft
                    : pressed
                    ? theme.colors.surfaceMuted
                    : theme.colors.surfaceMuted,
                  borderWidth: 1.5,
                  borderColor: active
                    ? theme.colors.primary
                    : 'transparent',
                })}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: active
                      ? theme.colors.primary
                      : theme.colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather
                    name={opt.icon}
                    size={16}
                    color={
                      active
                        ? theme.colors.textInverse
                        : theme.colors.primary
                    }
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    variant="body"
                    weight={active ? 'semibold' : 'medium'}
                    color={active ? 'primary' : 'textPrimary'}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginTop: 1 }}
                  >
                    {opt.description}
                  </Text>
                </View>

                {active ? (
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      backgroundColor: theme.colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather
                      name="check"
                      size={13}
                      color={theme.colors.textInverse}
                    />
                  </View>
                ) : (
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      borderWidth: 1.5,
                      borderColor: theme.colors.border,
                    }}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </View>
  );
};

export default ThemeToggle;