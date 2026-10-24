// src/screens/chat/ChatScreenHead.tsx
import React from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { Text, Avatar } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';

export default function ChatScreenHead() {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const accepted = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const customer = accepted?.clean?.user;

  const name =
    customer?.name ||
    `${customer?.first_name ?? ''} ${customer?.last_name ?? ''}`.trim() ||
    t('cleanerDashboard.customer_name', { defaultValue: 'Customer' });

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
        gap: spacing.sm,
      }}
    >
      <Avatar name={name} uri={customer?.avatar ?? undefined} size={36} />
      <View style={{ flex: 1 }}>
        <Text variant="bodySmall" style={{ fontWeight: '600', fontSize: 14 }}>
          {name}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            marginTop: 1,
          }}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.success,
            }}
          />
          <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
            {t('chat.online', { defaultValue: 'Online' })}
          </Text>
        </View>
      </View>
    </View>
  );
}