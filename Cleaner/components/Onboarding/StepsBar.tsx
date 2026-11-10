// Cleaner/components/Onboarding/StepsBar.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { FontAwesome5, Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@theme';
import { showToast } from '../../utils/showToast';

type StepKey = 'step1' | 'step2' | 'step3' | 'step4' | 'step5';

const CIRCLE = 40;
const ICON = 20;
const BADGE = 14;

const StepsTopbar: React.FC = () => {
  const { user, onboardingStatus } = useSelector((s: any) => s.user);
  const { completeProfileStage, avatar } = useSelector((s: any) => s.profile);
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  // ── Derived state (same rules as before) ─────────────────────────────
  const requiredBioFields = Array.isArray(
    onboardingStatus?.onboarding_status?.required_bio_fields,
  )
    ? onboardingStatus.onboarding_status.required_bio_fields
    : [];
  const requiresNewAvatar = requiredBioFields.includes('avatar');
  const hasExistingPhoto = user?.has_real_avatar ?? !!user?.avatar;
  const photoSatisfied = (!requiresNewAvatar && hasExistingPhoto) || !!avatar;

  const documentsSubmitted = (user?.document?.insurance_link?.length ?? 0) > 5;
  const trainingCompleted =
    user?.document?.training_status === 1 ||
    user?.document?.training_status === true;

  const needsUpdate =
    onboardingStatus?.onboarding_status?.bio_data === 1 ||
    onboardingStatus?.onboarding_status?.bio_data === true ||
    onboardingStatus?.onboarding_status?.document_upload === 1 ||
    onboardingStatus?.onboarding_status?.document_upload === true;

  const stepsLocked = documentsSubmitted && !trainingCompleted && !needsUpdate;

  const currentIndex = Math.max(
    1,
    Math.min(5, Number(completeProfileStage) || 1),
  );

  const isCompleted = (index: number): boolean => {
    switch (index) {
      case 1:
        return true; // email verified as soon as the user exists
      case 2:
        return photoSatisfied;
      case 3:
        return !!user?.first_name && !!user?.last_name;
      case 4:
        return documentsSubmitted;
      case 5:
        return trainingCompleted;
      default:
        return false;
    }
  };

  const isReachable = (index: number): boolean => {
    if (stepsLocked) return false;
    if (index <= currentIndex) return true;
    for (let i = 1; i < index; i += 1) {
      if (!isCompleted(i)) return false;
    }
    return true;
  };

  // ── Pulse animation for the active step ──────────────────────────────
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  // ── Animated fill of the connecting track ────────────────────────────
  const fillAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: (currentIndex - 1) / 4,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // animating width
    }).start();
  }, [currentIndex, fillAnim]);

  // ── Step icon set — identical to your original ───────────────────────
  const steps: { key: StepKey; renderIcon: (color: string) => React.ReactNode }[] = [
    {
      key: 'step1',
      renderIcon: (color) => (
        <MaterialCommunityIcons
          name="email-check-outline"
          size={ICON}
          color={color}
        />
      ),
    },
    {
      key: 'step2',
      renderIcon: (color) => (
        <MaterialIcons name="add-a-photo" size={ICON} color={color} />
      ),
    },
    {
      key: 'step3',
      renderIcon: (color) => (
        <MaterialCommunityIcons
          name="account-details"
          size={ICON}
          color={color}
        />
      ),
    },
    {
      key: 'step4',
      renderIcon: (color) => (
        <MaterialIcons name="verified" size={ICON} color={color} />
      ),
    },
    {
      key: 'step5',
      renderIcon: (color) => (
        <MaterialIcons name="ondemand-video" size={ICON} color={color} />
      ),
    },
  ];

  const onPressStep = (index: number) => {
    if (index === 3 && !photoSatisfied) {
      showToast({ type: 0, message: t('onboarding.photo_required') });
      navigation.navigate('step2');
      return;
    }
    navigation.navigate(steps[index - 1].key);
  };

  return (
    <View
      style={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {/* Connector track painted behind the circles. Left/right are offset
            by half a circle so the line visually meets circle centers. */}
        <View
          style={{
            position: 'absolute',
            left: CIRCLE / 2,
            right: CIRCLE / 2,
            top: CIRCLE / 2 - 1,
            height: 2,
            backgroundColor: colors.divider,
          }}
        />
        <Animated.View
          style={{
            position: 'absolute',
            left: CIRCLE / 2,
            top: CIRCLE / 2 - 1,
            height: 2,
            backgroundColor: colors.primary,
            width: fillAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
            maxWidth: '100%',
          }}
        />

        {steps.map((step, i) => {
          const index = i + 1;
          const completed = isCompleted(index);
          const active = index === currentIndex;
          const reachable = isReachable(index);

          // Circle fill color
          const bg = completed || active ? colors.primary : colors.surfaceMuted;
          // Icon color
          const fg =
            completed || active ? colors.textInverse : colors.textMuted;

          return (
            <View key={step.key} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={{
                  width: CIRCLE + 14,
                  height: CIRCLE + 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
            

                <Pressable
                  disabled={!reachable}
                  onPress={() => onPressStep(index)}
                  hitSlop={8}
                  style={{
                    width: CIRCLE,
                    height: CIRCLE,
                    borderRadius: CIRCLE / 2,
                    backgroundColor: bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: reachable ? 1 : 0.55,
                    shadowColor: '#000',
                    shadowOpacity: active ? 0.12 : 0.04,
                    shadowRadius: active ? 10 : 4,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: active ? 4 : 1,
                  }}
                >
                  {step.renderIcon(fg)}
                </Pressable>

                {/* Small check badge pinned to bottom-right when completed.
                    Only rendered for completed steps — the icon above is
                    always the semantic one from your original file. */}
                {completed ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      right: (CIRCLE + 19 - CIRCLE) / 2 - BADGE / 2 - 1,
                      bottom: (CIRCLE + 19 - CIRCLE) / 2 - BADGE / 2 - 1,
                    
                      borderRadius: BADGE / 2,
                      backgroundColor: colors.surface,
                 
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={19
                      }
                      color={colors.primary}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default StepsTopbar;