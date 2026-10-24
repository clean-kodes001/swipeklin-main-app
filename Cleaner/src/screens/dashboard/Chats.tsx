// src/screens/dashboard/Chats.tsx
import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function ChatsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const hasActiveJob = !!acceptedClean;
  const customerName =
    acceptedClean?.clean?.user?.first_name ??
    acceptedClean?.clean?.user?.name ??
    t('cleanerDashboard.customer_name', { defaultValue: 'Customer' });

  const goToChat = () => {
    if (hasActiveJob) navigation.navigate('ChatRoom');
    else navigation.navigate('ActiveClean');
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={t('chat.title', { defaultValue: 'Chats' })} />
      </View>

      <View
        style={{
          flex: 1,
          padding: spacing.lg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.lg,
          }}
        >
          <Feather name="message-circle" size={40} color={colors.primary} />
        </View>

        <Text variant="h2" align="center" style={{ marginBottom: spacing.sm }}>
          {hasActiveJob
            ? t('chat.title', { defaultValue: 'Chats' })
            : t('cleanerDashboard.chats_in_development', {
                defaultValue: 'Chats are available during an active job',
              })}
        </Text>

        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ lineHeight: 22, marginBottom: spacing.lg }}
        >
          {hasActiveJob
            ? t('chat.subtitleActive', {
                defaultValue:
                  'You have an active job. Open it to chat with your customer.',
              })
            : t('chat.subtitleIdle', {
                defaultValue:
                  'When you accept a job, you can chat with the customer from inside the active job screen.',
              })}
        </Text>

        {hasActiveJob && (
          <Card style={{ width: '100%', marginBottom: spacing.md }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: colors.surfaceMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="title" color="textSecondary">
                  {(customerName[0] ?? 'C').toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {t('cleanerDashboard.customer_name', { defaultValue: 'Customer' })}
                </Text>
                <Text variant="title" numberOfLines={1}>
                  {customerName}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textMuted} />
            </View>
          </Card>
        )}

        <Button
          label={
            hasActiveJob
              ? t('cleanerDashboard.chat', { defaultValue: 'Open chat' })
              : t('dashboard.tab_active_clean', { defaultValue: 'View active job' })
          }
          onPress={goToChat}
          size="lg"
          fullWidth
        />
      </View>
    </Screen>
  );
}