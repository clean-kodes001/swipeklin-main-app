// src/components/Home/RoomCounterGrid.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';
import type { CleanRooms } from '../../domain/models/clean';

interface Props {
  rooms: CleanRooms;
  onChange: (rooms: CleanRooms) => void;
  /** Which 4-tile page to show. 0 → items 0..3, 1 → items 4..7 */
  page: number;
  /** Number of tiles per page */
  pageSize?: number;
}

/**
 * Rooms that must always have at least 1 unit — you can never book a clean
 * with zero bedrooms or zero washrooms. All other room types start at 0.
 */
const MIN_ONE: ReadonlySet<keyof CleanRooms> = new Set([
  'bedrooms',
  'washrooms',
]);

const minFor = (key: keyof CleanRooms) => (MIN_ONE.has(key) ? 1 : 0);

const RoomCounterGrid: React.FC<Props> = ({
  rooms,
  onChange,
  page,
  pageSize = 4,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const fields: { key: keyof CleanRooms; label: string }[] = [
    { key: 'bedrooms', label: t('home.bedrooms') },
    { key: 'washrooms', label: t('home.washrooms') },
    { key: 'kitchens', label: t('home.kitchens') },
    { key: 'otherRooms', label: t('home.other_rooms') },
    { key: 'livingRooms', label: t('home.living_rooms') },
    { key: 'diningRooms', label: t('home.dining_rooms') },
    { key: 'laundryRooms', label: t('home.laundry_rooms') },
    { key: 'officeRooms', label: t('home.office_rooms') },
  ];

  const start = page * pageSize;
  const pageFields = fields.slice(start, start + pageSize);

  const set = (key: keyof CleanRooms, v: number) => {
    const min = minFor(key);
    onChange({ ...rooms, [key]: Math.max(min, Math.min(20, v)) });
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -spacing.xs,
      }}
    >
      {pageFields.map((f) => {
        const value = rooms[f.key];
        const min = minFor(f.key);
        const canDec = value > min;
        const canInc = value < 20;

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

export default RoomCounterGrid;