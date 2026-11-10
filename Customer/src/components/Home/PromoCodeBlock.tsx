// src/components/Home/PromoCodeBlock.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Input, Button } from '../../ui';
import { formatCurrency, safeCurrencyCode } from '../../lib/format';

export interface AppliedPromo {
  code: string;
  percentOff?: number;
  amountOff?: number;
  description?: string;
}

interface Props {
  applied: AppliedPromo | null;
  onApply: (promo: AppliedPromo) => void;
  onRemove?: () => void;
  onValidate?: (code: string) => Promise<AppliedPromo | null>;

  /** Server amounts — the only source of truth for the price rows */
  originalAmount: number;      // CALCULATE_PRICE → clean.amount_subtotal (or amount)
  discountedAmount: number;    // CALCULATE_PRICE → clean.amount_total
  savedAmount: number;         // CALCULATE_PRICE → clean.amount_saved
  currency?: string;           // CALCULATE_PRICE → clean.currency_pay
}

const FIELD_H = 40;
const PAD_X = 12;
const PAD_Y = 10;
const GAP = 10;

export const PromoCodeBlock: React.FC<Props> = ({
  applied,
  onApply,
  onRemove,
  onValidate,
  originalAmount,
  discountedAmount,
  savedAmount,
  currency = 'CAD',
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, radius } = theme;

  const [expanded, setExpanded] = useState(true);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const apply = async () => {
    setError(null);
    setLoading(true);
    try {
      let result: AppliedPromo | null = null;
      if (onValidate) {
        result = await onValidate(code.trim().toUpperCase());
      }
      if (!result) {
        setError(
          t('home.promo_invalid', { defaultValue: 'Invalid promo code' }),
        );
        return;
      }
      onApply(result);
      setExpanded(false);
      setCode('');
    } catch (err: any) {
      const message =
        (typeof err?.message === 'string' && err.message) ||
        err?.response?.data?.message ||
        t('home.promo_invalid', { defaultValue: 'Invalid promo code' });

      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn('[PromoCodeBlock] validate failed:', message);
      }
      setError(String(message));
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    onRemove?.();
    setExpanded(true);
  };

  const currencyCode = safeCurrencyCode(currency, 'CAD');

  // If server hasn't told us the discount yet, fall back to "no savings"
  const hasDiscount = savedAmount > 0 && discountedAmount > 0;

  // ═══════════════════════════════════════════════════════════
  // APPLIED — shows the actual server amounts
  // ═══════════════════════════════════════════════════════════
  if (applied) {
    return (
      <View
        style={{
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.success,
          backgroundColor: colors.successSoft,
          paddingVertical: PAD_Y,
          paddingHorizontal: PAD_X,
        }}
      >
        {/* Row 1 — code + description + remove */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginBottom: 8,
          }}
        >
          <Feather name="check-circle" size={13} color={colors.success} />
          <Text
            variant="bodySmall"
            style={{ fontWeight: '700', fontSize: 12, color: colors.success }}
            numberOfLines={1}
          >
            {applied.code}
          </Text>
          {applied.description && (
            <Text
              variant="caption"
              color="textPrimary"
              numberOfLines={1}
              style={{ fontSize: 10, flex: 1 }}
            >
              · {applied.description}
            </Text>
          )}
          {onRemove && (
            <TouchableOpacity
              onPress={handleRemove}
              hitSlop={10}
              accessibilityLabel={t('home.remove_promo', {
                defaultValue: 'Remove promo code',
              })}
              style={{ padding: 2 }}
            >
              <Feather name="x" size={14} color={colors.success} />
            </TouchableOpacity>
          )}
        </View>

        {/* Price rows — only shown once the server has produced a real discount */}
        {hasDiscount && (
          <>
            <View style={{ height: 1, backgroundColor: `${colors.success}33` }} />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                paddingVertical: 8,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  variant="caption"
                  style={{
                    fontSize: 8,
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    fontWeight: '700',
                    marginBottom: 2,
                    color: colors.textPrimary,
                  }}
                >
                  {t('home.originalPrice', { defaultValue: 'Original' })}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.textMuted,
                    textDecorationLine: 'line-through',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatCurrency(originalAmount, currencyCode)}
                </Text>
              </View>

              <View
                style={{
                  width: 24,
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingBottom: 2,
                }}
              >
                <Feather name="arrow-right" size={10} color={colors.success} />
              </View>

              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text
                  variant="caption"
                  style={{
                    fontSize: 8,
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    fontWeight: '700',
                    marginBottom: 2,
                    color: colors.textPrimary,
                  }}
                >
                  {t('home.withCodePrice', { defaultValue: 'With code' })}
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.success,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatCurrency(discountedAmount, currencyCode)}
                </Text>
              </View>
            </View>

            <View style={{ height: 1, backgroundColor: `${colors.success}33` }} />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 8,
              }}
            >
              <Text
                variant="caption"
                style={{ fontSize: 10, color: colors.textPrimary }}
              >
                {t('home.promo_discount', {
                  defaultValue: 'What you are saving',
                })}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.success,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatCurrency(savedAmount, currencyCode)}
              </Text>
            </View>
          </>
        )}
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // COLLAPSED
  // ═══════════════════════════════════════════════════════════
  if (!expanded) {
    return (
      <TouchableOpacity
        onPress={() => setExpanded(true)}
        activeOpacity={0.85}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          height: FIELD_H,
          paddingHorizontal: PAD_X,
          borderRadius: radius.md,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: colors.borderStrong,
          backgroundColor: colors.surface,
        }}
      >
        <Feather name="tag" size={14} color={colors.primary} />
        <Text
          variant="bodySmall"
          style={{ flex: 1, fontSize: 13, color: colors.textPrimary }}
        >
          {t('home.add_promo', { defaultValue: 'Add a promo code' })}
        </Text>
        <Feather name="plus" size={14} color={colors.textMuted} />
      </TouchableOpacity>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // EXPANDED
  // ═══════════════════════════════════════════════════════════
  return (
    <View
      style={{
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: error ? '#EF4444' : colors.borderStrong,
        backgroundColor: colors.surface,
        paddingVertical: PAD_Y,
        paddingHorizontal: PAD_X,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: GAP,
        }}
      >
        <Text
          variant="caption"
          style={{ fontSize: 11, fontWeight: '600', color: colors.textPrimary }}
        >
          {t('home.promo_code', { defaultValue: 'Promo code' })}
        </Text>
        <TouchableOpacity onPress={() => setExpanded(false)} hitSlop={8}>
          <Feather name="x" size={14} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8 }}>
        <View style={{ flex: 1, height: FIELD_H }}>
          <Input
            value={code}
            onChangeText={(v) => {
              setCode(v);
              if (error) setError(null);
            }}
            placeholder={t('home.promo_placeholder', {
              defaultValue: 'Enter code',
            })}
            autoCapitalize="characters"
            autoCorrect={false}
            containerStyle={{
              flex: 1,
              height: FIELD_H,
              borderWidth: 1,
              borderColor: error ? '#EF4444' : colors.borderStrong,
              borderRadius: 10,
              justifyContent: 'center',
            }}
            style={{
              height: FIELD_H - 2,
              paddingHorizontal: 10,
              paddingVertical: 0,
              fontSize: 13,
              textAlignVertical: 'center',
            }}
          />
        </View>

        <View style={{ height: FIELD_H }}>
          <Button
            label={t('common.apply', { defaultValue: 'Apply' })}
            onPress={apply}
            loading={loading}
            disabled={!code.trim() || loading}
            style={{
              height: FIELD_H,
              paddingHorizontal: 16,
              paddingVertical: 0,
              justifyContent: 'center',
            }}
          />
        </View>
      </View>

      {/* Error message — rendered inside the container, below the input row */}
      {error && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 6,
            marginTop: 8,
            paddingHorizontal: 4,
          }}
        >
          <Feather
            name="alert-circle"
            size={12}
            color="#EF4444"
            style={{ marginTop: 2 }}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 11,
              color: '#EF4444',
              lineHeight: 15,
            }}
          >
            {error}
          </Text>
        </View>
      )}
    </View>
  );
};

export default PromoCodeBlock;