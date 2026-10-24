// src/components/Home/PromoCodeBlock.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Input, Button } from '../../ui';
import { formatCurrency } from '../../lib/format';

export interface AppliedPromo {
  code: string;
  /** percentage off, e.g. 10 for 10% */
  percentOff?: number;
  /** flat amount off */
  amountOff?: number;
  /** optional label, e.g. "WELCOME20" */
  description?: string;
}

interface Props {
  applied: AppliedPromo | null;
  onApply: (promo: AppliedPromo) => void;
  onRemove: () => void;
  currency?: string;
  baseAmount: number;
}

export const PromoCodeBlock: React.FC<Props> = ({
  applied,
  onApply,
  onRemove,
  currency = 'CAD',
  baseAmount,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [expanded, setExpanded] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Simple mock validation. Replace with API call later.
  const validate = (raw: string): AppliedPromo | null => {
    const c = raw.trim().toUpperCase();
    if (!c) return null;
    if (c === 'WELCOME20') {
      return { code: c, percentOff: 20, description: '20% off first clean' };
    }
    if (c === 'SAVE10') {
      return { code: c, amountOff: 10, description: `$${10} off` };
    }
    return null;
  };

  const apply = async () => {
    setError(null);
    setLoading(true);
    // TODO: swap for real API call
    const result = validate(code);
    setLoading(false);
    if (!result) {
      setError(t('home.promo_invalid'));
      return;
    }
    onApply(result);
    setExpanded(false);
    setCode('');
  };

  const discount =
    applied?.percentOff != null
      ? Math.round(baseAmount * (applied.percentOff / 100) * 100) / 100
      : applied?.amountOff ?? 0;

  // ── Applied state ────────────────────────────────────────────────────────
  if (applied) {
    return (
      <View
        style={{
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.success,
          backgroundColor: colors.successSoft,
          padding: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Feather name="check-circle" size={18} color={colors.success} />
          <View style={{ flex: 1 }}>
            <Text
              variant="body"
              style={{
                fontFamily: 'poppins-semibold',
                color: colors.success,
              }}
            >
              {applied.code}
            </Text>
            {applied.description && (
              <Text variant="caption" color="textSecondary">
                {applied.description}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={onRemove} hitSlop={8}>
            <Feather name="x" size={18} color={colors.success} />
          </TouchableOpacity>
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: spacing.sm,
            paddingTop: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.success + '33',
          }}
        >
          <Text variant="bodySmall" color="textSecondary">
            {t('home.promo_discount')}
          </Text>
          <Text
            variant="body"
            style={{ color: colors.success, fontFamily: 'poppins-semibold' }}
          >
            −{formatCurrency(discount, currency)}
          </Text>
        </View>
      </View>
    );
  }

  // ── Collapsed trigger ────────────────────────────────────────────────────
  if (!expanded) {
    return (
      <TouchableOpacity
        onPress={() => setExpanded(true)}
        activeOpacity={0.85}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <Feather name="tag" size={16} color={colors.primary} />
        <Text variant="body" style={{ flex: 1 }}>
          {t('home.add_promo')}
        </Text>
        <Feather name="plus" size={16} color={colors.textMuted} />
      </TouchableOpacity>
    );
  }

  // ── Expanded input ───────────────────────────────────────────────────────
  return (
    <View
      style={{
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text variant="label" color="textSecondary">
          {t('home.promo_code')}
        </Text>
        <TouchableOpacity onPress={() => setExpanded(false)} hitSlop={8}>
          <Feather name="x" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Input
            value={code}
            onChangeText={(v) => {
              setCode(v);
              if (error) setError(null);
            }}
            placeholder={t('home.promo_placeholder')}
            autoCapitalize="characters"
            autoCorrect={false}
            error={error ?? undefined}
          />
        </View>
        <Button
          label={t('common.apply')}
          onPress={apply}
          loading={loading}
          disabled={!code.trim() || loading}
          style={{ paddingHorizontal: spacing.lg, height: 52 }}
        />
      </View>
    </View>
  );
};

export default PromoCodeBlock;