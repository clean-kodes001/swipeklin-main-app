// Customer/src/components/Profile/ProfileCompletionSheet.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, Button } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MissingProfileField } from '../../navigation/MainTabs';

const { height: SCREEN_H } = Dimensions.get('window');

interface Props {
  visible: boolean;
  onClose: () => void;
  onComplete: () => void;
  /**
   * Fields the user still needs to fill. When non-empty the sheet lists
   * them explicitly and the CTA becomes "Complete my profile".
   * When empty (or omitted) the sheet still renders but the copy falls
   * back to the generic message.
   */
  missingFields?: MissingProfileField[];
}

/* Entrance / exit animation timings */
const BACKDROP_IN_MS = 200;
const BACKDROP_OUT_MS = 160;
const SHEET_IN_DAMPING = 22;
const SHEET_IN_STIFFNESS = 220;
const SHEET_IN_MASS = 0.8;
const SHEET_OUT_MS = 220;

export default function ProfileCompletionSheet({
  visible,
  onClose,
  onComplete,
  missingFields = [],
}: Props) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useAppTranslation();
  const insets = useSafeAreaInsets();

  /* Respect the OS reduce-motion setting. */
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => mounted && setReduceMotion(enabled))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => mounted && setReduceMotion(enabled),
    );
    return () => {
      mounted = false;
      // @ts-ignore — RN type includes remove() on the event subscription
      sub?.remove?.();
    };
  }, []);

  const backdrop = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;

  /* Animate in / out based on `visible`. */
  useEffect(() => {
    if (reduceMotion) {
      backdrop.setValue(visible ? 1 : 0);
      translateY.setValue(visible ? 0 : SCREEN_H);
      return;
    }

    if (visible) {
      backdrop.setValue(0);
      translateY.setValue(SCREEN_H);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: BACKDROP_IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: SHEET_IN_DAMPING,
          stiffness: SHEET_IN_STIFFNESS,
          mass: SHEET_IN_MASS,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 0,
          duration: BACKDROP_OUT_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: SCREEN_H,
          duration: SHEET_OUT_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduceMotion]);

  const dismiss = useCallback(() => {
    onClose();
  }, [onClose]);

  const complete = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const missingCount = missingFields.length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          opacity: backdrop,
        }}
      >
        {/* Tap anywhere on the dim backdrop to dismiss. */}
        <Pressable style={{ flex: 1 }} onPress={dismiss} />

        {/* Sheet */}
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            transform: [{ translateY }],
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.12,
            shadowRadius: 20,
            elevation: 20,
          }}
        >
          {/* Drag handle */}
          <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
            <View
              style={{
                width: 44,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
              }}
            />
          </View>

          <ScrollView
            style={{ maxHeight: SCREEN_H * 0.55 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md }}
          >
            {/* Icon */}
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  backgroundColor: `${colors.primary}14`,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: spacing.md,
                }}
              >
                <Feather name="user" size={34} color={colors.primary} />
              </View>
            </View>

            {/* Title + body */}
            <View style={{ alignItems: 'center', gap: 8 }}>
              <Text
                style={{
                  fontSize: 22,
                  lineHeight: 28,
                  color: colors.textPrimary,
                  textAlign: 'center',
                }}
              >
                {missingCount > 0
                  ? t('profile.prompt.title', {
                      defaultValue: 'Finish setting up your profile',
                    })
                  : t('profile.prompt.title_done', {
                      defaultValue: 'Your profile looks great',
                    })}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 22,
                  color: colors.textSecondary,
                  textAlign: 'center',
                  paddingHorizontal: spacing.sm,
                }}
              >
                {missingCount > 0
                  ? t('profile.prompt.body', {
                      defaultValue:
                        'A complete profile helps us match you with the right cleaner. It only takes a minute.',
                    })
                  : t('profile.prompt.body_done', {
                      defaultValue:
                        'You can update your details any time from the Profile tab.',
                    })}
              </Text>
            </View>

            {/* Missing fields list */}
            {missingCount > 0 && (
              <View
                style={{
                  marginTop: spacing.xs,
                  backgroundColor: `${colors.primary}0A`,
                  borderRadius: 16,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                  gap: 10,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    letterSpacing: 0.4,
                    color: colors.textMuted,
                    textTransform: 'uppercase',
                  }}
                >
                  {t('profile.prompt.still_missing', {
                    defaultValue: 'Still missing',
                  })}
                </Text>

                {missingFields.map((field) => (
                  <View
                    key={field.key}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: `${colors.primary}1A`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather
                        name="alert-circle"
                        size={13}
                        color={colors.primary}
                      />
                    </View>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14,
                        lineHeight: 20,
                        color: colors.textPrimary,
                      }}
                    >
                      {t(`profile.fields.${field.key}`, {
                        defaultValue: field.label,
                      })}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Actions */}
          <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
            {missingCount > 0 ? (
              <>
                <Button
                  label={t('profile.prompt.complete_cta', {
                    defaultValue: 'Complete my profile',
                  })}
                  onPress={complete}
                  size="lg"
                />
                <Button
                  label={t('profile.prompt.skip_cta', {
                    defaultValue: 'Remind me later',
                  })}
                  onPress={dismiss}
                  variant="ghost"
                  size="lg"
                />
              </>
            ) : (
              <Button
                label={t('profile.prompt.done_cta', {
                  defaultValue: 'Got it',
                })}
                onPress={dismiss}
                size="lg"
              />
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}