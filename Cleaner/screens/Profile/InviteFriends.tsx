// Cleaner/screens/Profile/InviteFriends.tsx
import React, {useCallback} from 'react';
import {
  ActivityIndicator,
  Alert,
  Clipboard,
  Image,
  Share,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {Feather} from '@expo/vector-icons';

import {Screen, Text, Button, Head} from '../../ui';
import {useTheme} from '@theme';
import {showToast} from '../../utils/showToast';
import {getProfile} from '../../store/actions/profile/getProfile';

const InviteFriends: React.FC = () => {
  const {t} = useTranslation();
  const {theme} = useTheme();
  const {colors, spacing, radius} = theme;
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const {user, pending} = useSelector((s: any) => s.user);
  const referralCode = user?.referral_code ?? '';

  // Refresh the profile on focus so `referral_code` is always up to date —
  // especially relevant when the user opens this screen directly without
  // visiting the Profile tab first (which is what triggers getProfile
  // elsewhere in the app).
  useFocusEffect(
    useCallback(() => {
      dispatch(getProfile());
    }, [dispatch]),
  );

  const copyToClipboard = () => {
    if (!referralCode) {
      showToast({
        type: 0,
        message: t('inviteFriends.no_code_yet', {
          defaultValue: 'Your referral code is not ready yet.',
        }),
      });
      return;
    }
    Clipboard.setString(referralCode);
    showToast({
      type: 1,
      title: t('inviteFriends.copied_title', {defaultValue: 'Copied'}),
      message: t('inviteFriends.copied_message', {
        defaultValue: 'Your referral code has been copied!',
      }),
    });
  };

  const shareReferralLink = async () => {
    if (!referralCode) {
      showToast({
        type: 0,
        message: t('inviteFriends.no_code_yet', {
          defaultValue: 'Your referral code is not ready yet.',
        }),
      });
      return;
    }
    try {
      await Share.share({
        message: `I'm inviting you to use SwipeKlin "Cleaner App" for your Cleaning Services Opportunities. Use the referral code: "${referralCode}" when signing up to earn me a referral bonus.\n\nYou can download the app from: swipeklin.com/download`,
      });
    } catch {
      Alert.alert(
        t('inviteFriends.share_error_title', {defaultValue: 'Error'}),
        t('inviteFriends.share_error_message', {
          defaultValue: 'Something went wrong while sharing.',
        }),
      );
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}>
        <Head
          pageTitle={t('inviteFriends.invite_button', {
            defaultValue: 'Invite Friends',
          })}
          type={2}
          navigation={navigation}
        />
      </View>

      <Screen padded scroll background="background">
        <View style={{alignItems: 'center'}}>
          <Image
            style={{height: 200, width: 200}}
            resizeMode="contain"
            source={require('../../../assets/media/images/refer_friend.png')}
          />
          <Text variant="h2" align="center" style={{marginTop: spacing.md}}>
            {t('inviteFriends.heading', {
              defaultValue: 'Invite friends and earn points',
            })}
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            align="center"
            style={{marginTop: spacing.sm}}>
            {t('inviteFriends.description', {
              defaultValue:
                'Invite friends & family and earn points when they sign up and use our service.',
            })}
          </Text>
        </View>

        {/* ── Referral code card ────────────────────────────────────── */}
        <View
          style={{
            padding: 20,
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.lg,
            marginTop: spacing.xl,
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
            }}>
            <Feather name="gift" size={14} color={colors.textMuted} />
            <Text variant="bodySmall" color="textMuted">
              {t('inviteFriends.referral_code_label', {
                defaultValue: 'Your referral code',
              })}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.surface,
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              gap: 12,
            }}>
            {pending && !referralCode ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text variant="bodySmall" color="textMuted">
                  {t('common.loading', {defaultValue: 'Loading…'})}
                </Text>
              </View>
            ) : referralCode ? (
              <Text
                variant="h3"
                weight="bold"
                style={{letterSpacing: 1.5, flex: 1}}
                numberOfLines={1}>
                {referralCode}
              </Text>
            ) : (
              <Text
                variant="bodySmall"
                color="textMuted"
                style={{flex: 1, lineHeight: 18}}>
                {t('inviteFriends.no_code_yet', {
                  defaultValue:
                    'Your referral code has not been assigned yet. Contact support if this persists.',
                })}
              </Text>
            )}

            <TouchableOpacity
              onPress={copyToClipboard}
              disabled={!referralCode}
              style={{
                backgroundColor: referralCode
                  ? colors.success
                  : colors.surfaceMuted,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: radius.sm,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                opacity: referralCode ? 1 : 0.5,
              }}>
              <Feather
                name="copy"
                size={13}
                color={referralCode ? colors.textInverse : colors.textMuted}
              />
              <Text
                variant="bodySmall"
                color={referralCode ? 'textInverse' : 'textMuted'}
                weight="semibold">
                {t('inviteFriends.copy', {defaultValue: 'Copy'})}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Button
          label={t('inviteFriends.invite_button', {
            defaultValue: 'Invite Friends',
          })}
          onPress={shareReferralLink}
          disabled={!referralCode}
          size="lg"
          fullWidth
          style={{marginTop: 24}}
        />

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{marginTop: 12, marginBottom: 24}}>
          {t('inviteFriends.terms_note', {
            defaultValue:
              '*By clicking invite friends, you agree to our terms and conditions.',
          })}
        </Text>
      </Screen>
    </Screen>
  );
};

export default InviteFriends;