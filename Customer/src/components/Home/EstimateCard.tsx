// src/components/Home/EstimateCard.tsx
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Card } from '../../ui';
import { formatMoney } from '../../lib/format';

interface Props {
  amount: number;
  currency?: string;
  loading?: boolean;
  error?: string | null;
}

const EstimateCard: React.FC<Props> = ({
  amount,
  currency = '',
  loading = false,
  error = null,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  // Match the rest of Home ("CAD $ 24.75"). The server sends `currency`
  // as an ISO code (CAD / NGN); append " $" only when it doesn't already
  // include a symbol, so a server-supplied "CAD $" passes through unchanged.
  const currencyLabel = /[^\w\s]/.test(currency)
    ? currency
    : `${currency.trim()} $`;

  return (
    <Card elevation="sm" padded={false}>
      <View style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
        {/* ── Total cost row ─────────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          style={{ fontSize: 11, color: '#000', marginBottom: 2 }}
        >
          {t('home.totalCost', { defaultValue: 'Total cost' })}
        </Text>

        {loading ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginTop: 4,
            }}
          >
            <ActivityIndicator size="small" color={colors.primary} />
            <Text
              style={{
                fontSize: 13,
                color: colors.textMuted,
                fontWeight: '500',
              }}
            >
              {t('home.calculating', { defaultValue: 'Calculating…' })}
            </Text>
          </View>
        ) : error ? (
          <Text
            style={{
              fontSize: 13,
              color: '#EF4444',
              marginTop: 2,
              fontWeight: '500',
            }}
          >
            {error}
          </Text>
        ) : (
          <Text
            variant="h1"
            color="primary"
            style={{
              fontSize: 22,
              lineHeight: 26,
              marginTop: 0,
              fontWeight: '700',
            }}
          >
            {formatMoney(amount, currencyLabel?.toUpperCase())}
          </Text>
        )}

        {/* ── Tax notice ─────────────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          style={{ fontSize: 10, lineHeight: 13, marginTop: 4 }}
        >
          {t('home.taxNotice', {
            defaultValue: 'Excluding applicable taxes.',
          })}
        </Text>
      </View>
    </Card>
  );
};

export default EstimateCard;