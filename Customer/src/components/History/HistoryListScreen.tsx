// src/components/History/HistoryListScreen.tsx
import React, { useMemo, useState } from 'react';
import { View, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Screen, AppBar, Chip, EmptyState } from '../../ui';
import { mockHistory } from '../../domain/mocks/mockHistory';
import type { MainStackParamList } from '../../navigation/types';

import HistoryCard from './HistoryCard';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Filter = 'all' | 'completed' | 'cancelled';

const FILTERS: Filter[] = ['all', 'completed', 'cancelled'];

export default function HistoryListScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return mockHistory;
    if (filter === 'completed')
      return mockHistory.filter((h) => h.status === 'completed');
    return mockHistory.filter((h) => h.status === 'cancelled');
  }, [filter]);

  const counts = useMemo(
    () => ({
      all: mockHistory.length,
      completed: mockHistory.filter((h) => h.status === 'completed').length,
      cancelled: mockHistory.filter((h) => h.status === 'cancelled').length,
    }),
    [],
  );

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.title')}
          onBack={() => navigation.goBack()}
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
              label={`${t(`history.tabs.${f}`)}${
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
            {filtered.length === 1 ? 'entry' : 'entries'}
          </Text>
        )}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="clock"
          title={
            filter === 'all'
              ? t('history.empty')
              : t('history.empty_filtered')
          }
          description={
            filter === 'all'
              ? 'Your completed and cancelled cleanings will appear here.'
              : 'Try a different filter to see more history.'
          }
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(h) => h.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <HistoryCard
              item={item}
              index={index}
              onPress={() =>
                navigation.navigate('HistoryDetails', {
                  bookingId: item.id,
                })
              }
            />
          )}
        />
      )}
    </Screen>
  );
}