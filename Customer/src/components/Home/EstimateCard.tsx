// src/components/Home/EstimateCard.tsx
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Card } from '../../ui';
import { formatCurrency } from '../../lib/format';

interface Props {
  amount: number;
  currency?: string;
}

const EstimateCard: React.FC<Props> = ({ amount, currency = 'CAD' }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <Card elevation="sm">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="body" color="textSecondary">{t('home.estimate')}</Text>
        <Text variant="h2" color="primary">{formatCurrency(amount, currency)}</Text>
      </View>
      <Text variant="caption" color="textMuted" style={{ marginTop: spacing.xs }}>
        {t('booking.fields.price')} · {t('common.optional')}
      </Text>
    </Card>
  );
};

export default EstimateCard;