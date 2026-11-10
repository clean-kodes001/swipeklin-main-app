// Customer/src/components/Profile/InviteFriendsScreen.tsx
import React from 'react';
import { View, ScrollView, Share, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import { useSelector } from 'react-redux';

import { Text, Button, Screen, AppBar, Card } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import type { RootState } from '../../state/slices/rootReducer';
import { processSuccess } from '../../lib/feedback/processSuccess';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'InviteFriends'>;

export default function InviteFriendsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const code = (user as any)?.referral_code ?? 'SK-REFERRAL';

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    processSuccess(t('toasts.copied', { defaultValue: 'Copied to clipboard' }));
  };

  const share = async () => {
    try {
      await Share.share({
        message: t('inviteFriends.share_message', { code }),
      });
    } catch {}
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('inviteFriends.title')}
          onBack={() => navigation.goBack()}
        />
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            alignSelf: 'center',
            backgroundColor: colors.primarySoft ?? `${colors.primary}14`,
            alignItems: 'center',
            justifyContent: 'center',
            marginVertical: spacing.lg,
          }}
        >
          <Feather name="gift" size={40} color={colors.primary} />
        </View>

        <Text variant="h2" align="center">
          {t('inviteFriends.heading')}
        </Text>
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          {t('inviteFriends.description')}
        </Text>

        <Card>
          <Text
            variant="label"
            color="textSecondary"
            style={{ marginBottom: spacing.xs }}
          >
            {t('inviteFriends.referral_code_label')}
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
          label={t('inviteFriends.invite_button')}
          leftIcon={
            <Feather
              name="share-2"
              size={16}
              color={colors.textOnPrimary ?? '#fff'}
            />
          }
          onPress={share}
          size="lg"
        />

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          {t('inviteFriends.terms')}
        </Text>
      </ScrollView>
    </Screen>
  );
}