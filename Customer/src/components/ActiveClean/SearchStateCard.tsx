// Customer/src/components/ActiveClean/SearchStateCard.tsx
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSelector } from 'react-redux';

import { Text, Button, Card } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/slices/rootReducer';

const TAG = '[SearchStateCard]';
const log = (...args: any[]) => console.log(TAG, ...args);

interface Props {
  onCancel: () => void;
  onContact: () => void;
  onTryAgain: () => void;
  failed?: boolean;
  countdownSeconds?: number;
}

/**
 * Presentational card. All side effects (retryClean, contactMe, close modal)
 * live in the parent screen so the two modals can't double-fire.
 */
const SearchStateCard: React.FC<Props> = ({
  onCancel,
  onContact,
  onTryAgain,
  failed,
  countdownSeconds = 90,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const clean = useSelector((s: RootState) => s.user.clean);
  const [remaining, setRemaining] = useState(countdownSeconds);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (failed) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [failed, pulse]);

  useEffect(() => {
    if (failed) return;
    setRemaining(countdownSeconds);
    const id = setInterval(() => setRemaining(r => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [failed, countdownSeconds]);

  const handleTryAgain = () => {
    log('Try again pressed', { cleanId: clean?.id });
    onTryAgain();
  };

  const handleContact = () => {
    log('Contact me pressed', { cleanId: clean?.id });
    onContact();
  };

  const handleCancel = () => {
    log('Cancel pressed', { cleanId: clean?.id });
    onCancel();
  };

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.1],
  });

  if (failed) {
    return (
      <Card>
        <View style={{ paddingVertical: spacing.sm }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              marginBottom: spacing.sm,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: `${colors.warning ?? '#FFB800'}18`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather
                name="alert-circle"
                size={20}
                color={colors.warning ?? '#FFB800'}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="title" style={{ fontSize: 15 }}>
                {t('activeClean.no_cleaner_title', {
                  defaultValue: 'No cleaner found',
                })}
              </Text>
              <Text
                variant="caption"
                color="textMuted"
                numberOfLines={2}
                style={{ marginTop: 2, fontSize: 12 }}
              >
                {t('activeClean.no_cleaner_body', {
                  defaultValue:
                    'No cleaners are available right now. Try again, or let us contact you.',
                })}
              </Text>
            </View>
          </View>

          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <Button
              label={t('activeClean.try_again', { defaultValue: 'Try again' })}
              onPress={handleTryAgain}
              size="md"
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button
                  label={t('activeClean.contact_me', {
                    defaultValue: 'Contact me',
                  })}
                  variant="outline"
                  onPress={handleContact}
                  size="sm"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={t('common.cancel', { defaultValue: 'Cancel' })}
                  variant="ghost"
                  onPress={handleCancel}
                  size="sm"
                />
              </View>
            </View>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
        <View
          style={{
            width: 96,
            height: 96,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.md,
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: colors.primary,
              opacity: ringOpacity,
              transform: [{ scale }],
            }}
          />
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: `${colors.primary}15`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Animated.View style={{ transform: [{ scale }] }}>
              <Feather name="search" size={26} color={colors.primary} />
            </Animated.View>
          </View>
        </View>

        <Text
          variant="title"
          align="center"
          style={{ fontSize: 16, marginBottom: 4 }}
        >
          {t('activeClean.searching', {
            defaultValue: 'Searching for cleaners',
          })}
        </Text>
        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ fontSize: 12, marginBottom: spacing.md }}
        >
          Usually takes less than a minute
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderRadius: 12,
            backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
          }}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.primary,
            }}
          />
          <Text
            variant="caption"
            style={{ fontSize: 12, color: colors.textSecondary }}
          >
            {remaining > 0
              ? `Searching for ${Math.floor(remaining / 60)}:${String(
                  remaining % 60,
                ).padStart(2, '0')}`
              : 'Finishing up…'}
          </Text>
        </View>
      </View>
    </Card>
  );
};

export default SearchStateCard;