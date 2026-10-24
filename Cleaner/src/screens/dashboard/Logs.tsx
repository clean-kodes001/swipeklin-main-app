// src/screens/dashboard/Logs.tsx
import React, { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Chip, EmptyState, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState, AppDispatch } from '../../state/store';
import { clearLogs } from '../../state/slices/logSlice';

type Level = 'info' | 'warn' | 'error';

const LEVEL_TONE: Record<Level, 'info' | 'warning' | 'danger'> = {
  info: 'info',
  warn: 'warning',
  error: 'danger',
};

const LEVEL_ICON: Record<Level, keyof typeof Feather.glyphMap> = {
  info: 'info',
  warn: 'alert-triangle',
  error: 'x-circle',
};

export default function LogsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const logs = useSelector((s: RootState) => s.log.logs);
  const [filter, setFilter] = useState<Level | 'all'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((l) => l.level === filter);
  }, [logs, filter]);

  const counts = useMemo(
    () => ({
      all: logs.length,
      info: logs.filter((l) => l.level === 'info').length,
      warn: logs.filter((l) => l.level === 'warn').length,
      error: logs.filter((l) => l.level === 'error').length,
    }),
    [logs],
  );

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('logs.title', { defaultValue: 'Logs' })}
          rightAction={
            logs.length > 0 ? (
              <TouchableOpacity
                onPress={() => dispatch(clearLogs())}
                hitSlop={8}
                activeOpacity={0.7}
              >
                <Feather name="trash-2" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ) : undefined
          }
        />

        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            marginBottom: spacing.md,
            flexWrap: 'wrap',
          }}
        >
          <Chip
            label={`${t('common.all', { defaultValue: 'All' })} (${counts.all})`}
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          <Chip
            label={`Info (${counts.info})`}
            selected={filter === 'info'}
            onPress={() => setFilter('info')}
          />
          <Chip
            label={`Warn (${counts.warn})`}
            selected={filter === 'warn'}
            onPress={() => setFilter('warn')}
          />
          <Chip
            label={`Error (${counts.error})`}
            selected={filter === 'error'}
            onPress={() => setFilter('error')}
          />
        </View>
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="file-text"
          title={t('logs.empty', { defaultValue: 'No logs yet' })}
          description={t('logs.emptyBody', {
            defaultValue:
              'Action logs (thunk dispatches, socket events, location samples) will appear here.',
          })}
        />
      ) : (
        <FlatList
          data={filtered.slice().reverse()}
          keyExtractor={(item, i) => `${item.time}-${i}`}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.sm,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Card style={{ padding: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: spacing.sm,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor:
                      item.level === 'error'
                        ? `${colors.danger}14`
                        : item.level === 'warn'
                        ? `${colors.warning}14`
                        : `${colors.info}14`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather
                    name={LEVEL_ICON[item.level]}
                    size={14}
                    color={
                      item.level === 'error'
                        ? colors.danger
                        : item.level === 'warn'
                        ? colors.warning
                        : colors.info
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      variant="caption"
                      style={{
                        fontSize: 10,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        color:
                          item.level === 'error'
                            ? colors.danger
                            : item.level === 'warn'
                            ? colors.warning
                            : colors.info,
                      }}
                    >
                      {item.level}
                    </Text>
                    <Text variant="caption" color="textMuted" style={{ fontSize: 10 }}>
                      {new Date(item.time).toLocaleTimeString()}
                    </Text>
                  </View>
                  <Text
                    variant="bodySmall"
                    numberOfLines={6}
                    style={{ marginTop: 2, lineHeight: 18 }}
                  >
                    {item.message}
                  </Text>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}