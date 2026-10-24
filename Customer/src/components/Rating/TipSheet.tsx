// src/components/Rating/TipSheet.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Modal } from '../../ui';
import { formatCurrency } from '../../lib/format';

interface Props {
  visible: boolean;
  baseAmount: number;
  currency?: string;
  onClose: () => void;
  onSubmit: (percentage: number | null) => void;
}

const TipSheet: React.FC<Props> = ({
  visible,
  baseAmount,
  currency = 'CAD',
  onClose,
  onSubmit,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const [pct, setPct] = React.useState<number | null>(15);

  const options = [0, 10, 15, 20];

  return (
    <Modal statusBarTranslucent visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" align="center">{t('rating.tip.title')}</Text>
      <Text variant="bodySmall" color="textSecondary" align="center" style={{ marginTop: spacing.xs, marginBottom: spacing.lg }}>
        {t('rating.tip.subtitle')}
      </Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg }}>
        {options.map((p) => {
          const active = pct === p;
          const amount = (baseAmount * p) / 100;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => setPct(p)}
              style={{
                flex: 1,
                padding: spacing.md,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primarySoft : colors.surface,
                alignItems: 'center',
              }}
            >
              <Text variant="title" color={active ? 'primary' : 'textPrimary'}>
                {p === 0 ? t('rating.tip.no_tip') : `${p}%`}
              </Text>
              {p > 0 && (
                <Text variant="caption" color="textMuted">
                  {formatCurrency(amount, currency)}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Button
        label={t('rating.tip.confirm')}
        onPress={() => onSubmit(pct)}
        size="lg"
      />
    </Modal>
  );
};

export default TipSheet;