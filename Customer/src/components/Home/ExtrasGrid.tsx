// src/components/Home/ExtrasGrid.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';
import type { CleanExtras } from '../../domain/models/clean';

interface Props {
  extras: CleanExtras;
  onChange: (extras: CleanExtras) => void;
  page: number;
  pageSize?: number;
}

const ExtrasGrid: React.FC<Props> = ({
  extras,
  onChange,
  page,
  pageSize = 4,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const fields: { key: keyof CleanExtras; label: string }[] = [
    { key: 'refrigerators', label: t('home.refrigerators') },
    { key: 'stoves', label: t('home.stoves') },
    { key: 'dishWasher', label: t('home.dish_washer') },
    { key: 'microwave', label: t('home.microwave') },
  ];

  const start = page * pageSize;
  const pageFields = fields.slice(start, start + pageSize);

  const set = (key: keyof CleanExtras, v: number) =>
    onChange({ ...extras, [key]: Math.max(0, Math.min(5, v)) });

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -spacing.xs,
      }}
    >
      {pageFields.map((f) => {
        const value = extras[f.key];
        const canDec = value > 0;
        const canInc = value < 5;

        return (
          <View
            key={f.key}
            style={{
              width: '50%',
              paddingHorizontal: spacing.xs,
              marginBottom: spacing.sm,
            }}
          >
            <View
              style={{
                borderRadius: radius.md,
                borderWidth: 0,
                borderColor: value > 0 ? colors.primary : colors.border,
                backgroundColor:
                  value > 0 ? colors.primarySoft : colors.surface,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.sm,
              }}
            >
              <Text
                variant="caption"
                color="textMuted"
                numberOfLines={1}
                style={{ marginBottom: 6 }}
              >
                {f.label}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <TouchableOpacity
                  onPress={() => set(f.key, value - 1)}
                  disabled={!canDec}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: canDec
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  }}
                >
                  <Feather
                    name="minus"
                    size={14}
                    color={canDec ? colors.primary : colors.disabledText}
                  />
                </TouchableOpacity>

                <Text
                  variant="title"
                  color={value > 0 ? 'primary' : 'textMuted'}
                >
                  {value}
                </Text>

                <TouchableOpacity
                  onPress={() => set(f.key, value + 1)}
                  disabled={!canInc}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: canInc
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  }}
                >
                  <Feather
                    name="plus"
                    size={14}
                    color={canInc ? colors.primary : colors.disabledText}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

export default ExtrasGrid;