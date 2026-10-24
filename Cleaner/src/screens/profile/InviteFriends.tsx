// src/screens/profile/InviteFriends.tsx
import React from 'react';
import { View, ScrollView, Share, TouchableOpacity } from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'InviteFriends'>;

export default function InviteFriendsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const code = user?.referral_code || 'SWIPE-SK2026';

  const copy = async () => {
    await Clipboard.setStringAsync(code);
  };

  const share = async () => {
    try {
      await Share.share({
        message: t('inviteFriends.shareMessage', {
          defaultValue: 'Join me on SwipeKlin for cleaning gigs. Use my code: {{code}}',
          code,
        }),
      });
    } catch {}
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('inviteFriends.title', { defaultValue: 'Invite friends' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            alignSelf: 'center',
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginVertical: spacing.lg,
          }}
        >
          <Feather name="gift" size={40} color={colors.primary} />
        </View>

        <Text variant="h2" align="center">
          {t('inviteFriends.heading', { defaultValue: 'Invite friends and earn rewards' })}
        </Text>

        <Text variant="body" color="textSecondary" align="center" style={{ lineHeight: 22 }}>
          {t('inviteFriends.description', {
            defaultValue: 'Invite friends & family and earn points when they sign up and complete their first clean.',
          })}
        </Text>

        <Card>
          <Text variant="label" color="textSecondary" style={{ marginBottom: spacing.xs }}>
            {t('inviteFriends.codeLabel', { defaultValue: 'Your referral code' })}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.md,
            }}
          >
            <Text variant="h3" style={{ flex: 1, letterSpacing: 2 }}>
              {code}
            </Text>
            <TouchableOpacity onPress={copy} hitSlop={8}>
              <Feather name="copy" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </Card>

        <Button
          label={t('inviteFriends.shareButton', { defaultValue: 'Share invite' })}
          onPress={share}
          size="lg"
        />

        <Text variant="caption" color="textMuted" align="center" style={{ marginTop: spacing.sm }}>
          {t('inviteFriends.terms', { defaultValue: '*By sharing, you agree to our terms and conditions.' })}
        </Text>
      </ScrollView>
    </Screen>
  );
}