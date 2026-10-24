// src/components/ActiveClean/AmendRequestSheet.tsx
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Modal, Divider } from '../../ui';
import { formatCurrency } from '../../lib/format';

interface Props {
  visible: boolean;
  onClose: () => void;
  originalAmount: number;
  amendedAmount: number;
  cleanerName: string;
  note?: string;
  currency?: string;
  onAccept: () => void;
  onDecline: () => void;
}

const AmendRequestSheet: React.FC<Props> = ({
  visible,
  onClose,
  originalAmount,
  amendedAmount,
  cleanerName,
  note,
  currency = 'CAD',
  onAccept,
  onDecline,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <Modal statusBarTranslucent  visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
        {t('activeClean.amend_request')}
      </Text>

      <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">From</Text>
          <Text variant="title">{cleanerName}</Text>
        </View>
        <Divider />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">Original</Text>
          <Text variant="title">{formatCurrency(originalAmount, currency)}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">Amended</Text>
          <Text variant="title" color="primary">
            {formatCurrency(amendedAmount, currency)}
          </Text>
        </View>
        {note && (
          <>
            <Divider />
            <Text variant="bodySmall" color="textSecondary">Note</Text>
            <Text variant="body">{note}</Text>
          </>
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button label={t('activeClean.amend_decline')} variant="outline" onPress={onDecline} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={t('activeClean.amend_accept')} onPress={onAccept} />
        </View>
      </View>
    </Modal>
  );
};

export default AmendRequestSheet;