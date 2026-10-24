// src/screens/history/History.tsx
import React, { useMemo, useState } from 'react';
import { View, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Chip, EmptyState, Spinner } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import { mockHistory } from '../../domain/mocks';
import type { HistoryRow } from '../../domain/models/history';

import HistoryItem from './HistoryItem';

type Nav = NativeStackNavigationProp<MainStackParamList>;

type Filter = 'all' | 'completed' | 'cancelled';

const FILTERS: Filter[] = ['all', 'completed', 'cancelled'];

const COMPLETED_STATUSES = [7, 10];
const CANCELLED_STATUSES = [2, 5, 6, 8, 9, 12];

export default function HistoryScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo<HistoryRow[]>(() => {
    if (filter === 'completed') {
      return mockHistory.filter((h) => COMPLETED_STATUSES.includes(h.status));
    }
    if (filter === 'cancelled') {
      return mockHistory.filter((h) => CANCELLED_STATUSES.includes(h.status));
    }
    return mockHistory;
  }, [filter]);

  const counts = useMemo(
    () => ({
      all: mockHistory.length,
      completed: mockHistory.filter((h) => COMPLETED_STATUSES.includes(h.status)).length,
      cancelled: mockHistory.filter((h) => CANCELLED_STATUSES.includes(h.status)).length,
    }),
    [],
  );

  return (
    <Screen padded={false}>
      {/* Header */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={t('history.title', { defaultValue: 'History' })} />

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
              label={`${t(`history.tabs.${f}`, {
                defaultValue:
                  f === 'all' ? 'All' : f === 'completed' ? 'Completed' : 'Cancelled',
              })}${counts[f] ? ` (${counts[f]})` : ''}`}
              selected={filter === f}
              onPress={() => setFilter(f)}
            />
          ))}
        </View>

        {filtered.length > 0 && (
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ marginBottom: spacing.sm }}
          >
            {filtered.length}{' '}
            {filtered.length === 1
              ? t('history.entry', { defaultValue: 'entry' })
              : t('history.entries', { defaultValue: 'entries' })}
          </Text>
        )}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="clock"
          title={t('history.empty', {
            defaultValue:
              filter === 'all'
                ? 'No jobs yet'
                : `No ${filter} jobs`,
          })}
          description={t('history.emptyBody', {
            defaultValue:
              'Completed and cancelled jobs will appear here once you finish a clean.',
          })}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(h) => h.clean.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <HistoryItem
              item={item}
              onPress={() =>
                navigation.navigate('HistoryDetails', { data: item })
              }
            />
          )}
        />
      )}
    </Screen>
  );
}