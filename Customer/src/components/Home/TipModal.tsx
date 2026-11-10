// Customer/src/components/Home/TipModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Animated, Pressable, View, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Button, Text } from '@ui';
import { formatMoney } from '../../lib/format';

interface Props {
  cleanId: string | number;
  cleanAmount: number;
  currency: string;
  onDone: (percentage: number | null) => void;
  onSkip?: () => void;
}

const TIP_PERCENTAGES = [0, 10, 15, 20, 25];
const SCREEN_HEIGHT = Dimensions.get('window').height;

const TipModal: React.FC<Props> = ({
  cleanAmount,
  currency,
  onDone,
  onSkip,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  // Default to 0 (No tip). The user must actively pick a percentage.
  const [selected, setSelected] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  // Animations: Backdrop fades in, Sheet slides up
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        damping: 20,
        stiffness: 200,
        mass: 0.8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetTranslateY]);

  const tipAmount = (cleanAmount * selected) / 100;

  const handleConfirm = () => {
    if (submitting) return;
    setSubmitting(true);
    // Small timeout allows the button's loading state to visually render
    setTimeout(() => {
      onDone(selected === 0 ? null : selected);
    }, 100);
  };

  const handleSkip = () => {
    if (submitting) return;
    if (onSkip) onSkip();
    else onDone(null);
  };

  const handleSelect = (pct: number) => {
    if (submitting) return;
    setSelected(pct);
  };

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 9999 }]}>
      {/* 1. Dimmed Backdrop (Fades in) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(0,0,0,0.5)', opacity: backdropOpacity },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={submitting ? undefined : handleSkip}
        />
      </Animated.View>

      {/* 2. Bottom Sheet (Slides up) */}
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: colors.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
          transform: [{ translateY: sheetTranslateY }],
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 20,
          elevation: 20,
        }}
      >
        {/* Drag Handle */}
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

        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.textPrimary, textAlign: 'center' }}>
            {t('tip.title', { defaultValue: 'Add a tip?' })}
          </Text>
          <Text style={{ fontSize: 14, color: colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>
            {t('tip.subtitle', {
              defaultValue: 'Your cleaner did a great job. Tip is optional.',
            })}
          </Text>
        </View>

        {/* Huge Amount Display — auto-shrinks to fit any screen */}
        <View style={{ alignItems: 'center', marginBottom: spacing.xl, paddingHorizontal: spacing.md }}>
          <Text
            style={{
              fontSize: 25,
              fontWeight: '900',
              color: selected > 0 ? colors.primary : colors.textPrimary,
              letterSpacing: -1.5,
              textAlign: 'center',
              width: '100%',
            }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatMoney(tipAmount, currency)}
          </Text>
        </View>

        {/* Percentage Row */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: spacing.xs,
            marginBottom: spacing.xl,
          }}
        >
          {TIP_PERCENTAGES.map(pct => {
            const active = selected === pct;
            return (
              <Pressable
                key={pct}
                onPress={() => handleSelect(pct)}
                disabled={submitting}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 16,
                  borderWidth: 1.5,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? `${colors.primary}10` : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: active ? '700' : '600',
                    color: active ? colors.primary : colors.textPrimary,
                  }}
                >
                  {pct === 0 ? t('tip.none', { defaultValue: 'No tip' }) : `${pct}%`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Action Buttons */}
        <View style={{ gap: spacing.sm }}>
          <Button
            label={t('tip.confirm', { defaultValue: 'Confirm' })}
            onPress={handleConfirm}
            loading={submitting}
            disabled={submitting}
            style={{ height: 54, borderRadius: 16 }}
          />
          <Button
            label={t('tip.skip', { defaultValue: 'Skip tip' })}
            variant="ghost"
            onPress={handleSkip}
            disabled={submitting}
            style={{ height: 48 }}
          />
        </View>
      </Animated.View>
    </View>
  );
};

export default TipModal;