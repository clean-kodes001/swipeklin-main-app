// Customer/src/components/Rating/TipSheet.tsx
import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Modal } from '@ui';
import { formatCurrency } from '../../lib/format';

interface Props {
  visible: boolean;
  baseAmount: number;
  currency?: string;
  onClose: () => void;
  onSubmit: (percentage: number | null) => Promise<void> | void;
  loading?: boolean;
}

const PERCENTAGES = [0, 10, 15, 20];

const TipSheet: React.FC<Props> = ({
  visible,
  baseAmount,
  currency = 'CAD',
  onClose,
  onSubmit,
  loading: loadingProp,
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, typography } = theme as any;

  const font = {
    regular: typography?.fontFamilyRegular ?? typography?.fontFamily ?? undefined,
    medium: typography?.fontFamilyMedium ?? typography?.fontFamily ?? undefined,
  };

  const [pct, setPct] = useState<number | null>(15);
  const [submitting, setSubmitting] = useState(false);

  const loading = loadingProp ?? submitting;

  const tipAmount = useMemo(
    () => (pct != null ? (baseAmount * pct) / 100 : 0),
    [pct, baseAmount],
  );

  const handleConfirm = async () => {
    if (loading) return;
    setSubmitting(true);
    try {
      await Promise.resolve(onSubmit(pct));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      statusBarTranslucent
      visible={visible}
      onClose={onClose}
      variant="sheet"
    >
      <View style={{ paddingBottom: insets.bottom + spacing.md }}>
        <View
          style={{
            width: 36,
            height: 4,
            borderRadius: 2,
            backgroundColor: colors.borderStrong ?? colors.border,
            alignSelf: 'center',
            marginBottom: spacing.md,
          }}
        />

        <Text
          style={{
            fontFamily: font.regular,
            fontSize: 20,
            letterSpacing: -0.2,
            color: colors.textPrimary,
            textAlign: 'center',
            marginBottom: 4,
          }}
        >
          {t('rating.tip.title', { defaultValue: 'Add a tip' })}
        </Text>
        <Text
          style={{
            fontFamily: font.regular,
            fontSize: 13,
            color: colors.textMuted,
            textAlign: 'center',
            marginBottom: spacing.lg,
          }}
        >
          {t('rating.tip.subtitle', {
            defaultValue: '100% goes to your cleaner',
          })}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            marginBottom: spacing.lg,
          }}
        >
          {PERCENTAGES.map(p => {
            const active = pct === p;
            const amount = (baseAmount * p) / 100;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setPct(p)}
                activeOpacity={0.7}
                style={{
                  flex: 1,
                  height: 72,
                  borderRadius: 12,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active
                    ? `${colors.primary}10`
                    : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <Text
                  style={{
                    fontFamily: font.medium,
                    fontSize: 16,
                    color: active ? colors.primary : colors.textPrimary,
                  }}
                >
                  {p === 0
                    ? t('rating.tip.no_tip', { defaultValue: 'None' })
                    : `${p}%`}
                </Text>
                {p > 0 && (
                  <Text
                    style={{
                      fontFamily: font.regular,
                      fontSize: 11,
                      color: colors.textMuted,
                    }}
                  >
                    {formatCurrency(amount, currency)}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            paddingVertical: spacing.sm,
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.divider,
            marginBottom: spacing.lg,
          }}
        >
          <Text
            style={{
              fontFamily: font.regular,
              fontSize: 13,
              color: colors.textMuted,
            }}
          >
            {t('rating.tip.you_tip', { defaultValue: 'You tip' })}
          </Text>
          <Text
            style={{
              fontFamily: font.medium,
              fontSize: 20,
              color: colors.textPrimary,
            }}
          >
            {formatCurrency(tipAmount, currency)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleConfirm}
          disabled={loading}
          activeOpacity={0.85}
          style={{
            height: 52,
            borderRadius: 12,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.sm,
          }}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              style={{
                fontFamily: font.medium,
                fontSize: 15,
                color: '#FFFFFF',
              }}
            >
              {pct === 0
                ? t('rating.tip.confirm_no_tip', {
                    defaultValue: 'Continue without tip',
                  })
                : t('rating.tip.confirm', {
                    defaultValue: `Add ${formatCurrency(
                      tipAmount,
                      currency,
                    )} tip`,
                  })}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onClose}
          disabled={loading}
          activeOpacity={0.6}
          style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            style={{
              fontFamily: font.regular,
              fontSize: 13,
              color: colors.textMuted,
            }}
          >
            {t('common.cancel', { defaultValue: 'Cancel' })}
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

export default TipSheet;