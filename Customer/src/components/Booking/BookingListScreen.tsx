// src/components/Booking/BookingListScreen.tsx
import React, { useMemo, useState } from 'react';
import { View, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Screen, AppBar, Chip, EmptyState } from '../../ui';
import { mockBookings } from '../../domain/mocks/mockBooking';
import type { MainStackParamList } from '../../navigation/types';

import BookingCard from './BookingCard';

type Nav = NativeStackNavigationProp<MainStackParamList>;

type Filter = 'upcoming' | 'completed' | 'cancelled';

const FILTERS: Filter[] = ['upcoming', 'completed', 'cancelled'];

const UPCOMING_STATUSES = ['pending', 'confirmed', 'accepted', 'arrived', 'in_progress'];

export default function BookingListScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [filter, setFilter] = useState<Filter>('upcoming');

  const filtered = useMemo(() => {
    if (filter === 'upcoming') {
      return mockBookings.filter((b) => UPCOMING_STATUSES.includes(b.status));
    }
    if (filter === 'completed') return mockBookings.filter((b) => b.status === 'completed');
    return mockBookings.filter((b) => b.status === 'cancelled');
  }, [filter]);

  const counts = useMemo(
    () => ({
      upcoming: mockBookings.filter((b) => UPCOMING_STATUSES.includes(b.status)).length,
      completed: mockBookings.filter((b) => b.status === 'completed').length,
      cancelled: mockBookings.filter((b) => b.status === 'cancelled').length,
    }),
    [],
  );

  // ── Header component: title + filters + count ─────────────
  const ListHeader = (
    <View style={{ paddingHorizontal: spacing.lg }}>
      <AppBar
        onBack={() => navigation.goBack()}
        title={t('booking.title')}
      />

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        {FILTERS.map((f) => (
          <Chip
            key={f}
            label={`${t(`booking.tabs.${f}`)}${
              counts[f] ? ` (${counts[f]})` : ''
            }`}
            selected={filter === f}
            onPress={() => setFilter(f)}
          />
        ))}
      </View>

      {filtered.length > 0 && (
        <Text
          variant="bodySmall"
          color="textSecondary"
          style={{ marginBottom: spacing.md }}
        >
          {filtered.length}{' '}
          {filtered.length === 1 ? 'booking' : 'bookings'}
        </Text>
      )}
    </View>
  );

  return (
    <Screen padded={false}>
      {filtered.length === 0 ? (
        <>
          {ListHeader}
          <EmptyState
            icon="calendar"
            title={
              filter === 'upcoming'
                ? t('booking.empty')
                : t('booking.empty_filtered')
            }
            description={
              filter === 'upcoming'
                ? 'Book your first cleaning to get started.'
                : 'Try a different filter to see more bookings.'
            }
          />
        </>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(b) => b.id}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={null}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <BookingCard
                booking={item}
                onPress={() =>
                  navigation.navigate('BookingDetails', { bookingId: item.id })
                }
              />
            </View>
          )}
        />
      )}
    </Screen>
  );
}