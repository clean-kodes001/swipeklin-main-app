// Customer/src/components/ActiveClean/AmendRequestSheet.tsx
import React from 'react';
import { View } from 'react-native';
import { useDispatch } from 'react-redux';

import { Text, Button, Modal, Divider } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { formatCurrency } from '../../lib/format';
import type { AppDispatch } from '../../state/store';
import { acceptAmend } from '../../state/actions/dashboard/acceptAmend';
import { declineAmend } from '../../state/actions/dashboard/declineAmend';

interface Props {
  visible: boolean;
  onClose: () => void;
  originalAmount: number;
  amendedAmount: number;
  cleanerName: string;
  note?: string;
  currency?: string;
  onAccept?: () => void;
  onDecline?: () => void;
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
  const dispatch = useDispatch<AppDispatch>();

  const handleAccept = () => {
    onAccept?.();
    dispatch(
      acceptAmend({ payload: { status: 1, notes: '' }, callBack: onClose }),
    );
  };

  const handleDecline = () => {
    onDecline?.();
    dispatch(
      declineAmend({ payload: { status: 2, notes: '' }, callBack: onClose }),
    );
  };

  return (
    <Modal
      statusBarTranslucent
      visible={visible}
      onClose={onClose}
      variant="sheet"
    >
      <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
        {t('activeClean.amend_request', {
          defaultValue: 'Amend request',
        })}
      </Text>

      <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">
            {t('amend_sheet.from', { defaultValue: 'From' })}
          </Text>
          <Text variant="title">{cleanerName}</Text>
        </View>
        <Divider />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">
            {t('amend_sheet.original', { defaultValue: 'Original' })}
          </Text>
          <Text variant="title">
            {formatCurrency(originalAmount, currency)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodySmall" color="textSecondary">
            {t('amend_sheet.amended', { defaultValue: 'Amended' })}
          </Text>
          <Text variant="title" color="primary">
            {formatCurrency(amendedAmount, currency)}
          </Text>
        </View>
        {note && (
          <>
            <Divider />
            <Text variant="bodySmall" color="textSecondary">
              {t('amend_sheet.note', { defaultValue: 'Note' })}
            </Text>
            <Text variant="body">{note}</Text>
          </>
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            label={t('activeClean.amend_decline', { defaultValue: 'Decline' })}
            variant="outline"
            onPress={handleDecline}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={t('activeClean.amend_accept', { defaultValue: 'Accept' })}
            onPress={handleAccept}
          />
        </View>
      </View>
    </Modal>
  );
};

export default AmendRequestSheet;