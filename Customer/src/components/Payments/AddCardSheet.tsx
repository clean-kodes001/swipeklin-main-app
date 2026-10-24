// src/components/Payments/AddCardSheet.tsx
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Modal, Input } from '../../ui';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { number: string; expiry: string; cvc: string }) => void;
}

const AddCardSheet: React.FC<Props> = ({ visible, onClose, onSubmit }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [number, setNumber] = React.useState('');
  const [expiry, setExpiry] = React.useState('');
  const [cvc, setCvc] = React.useState('');

  return (
    <Modal statusBarTranslucent visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
        {t('payments.cards.add')}
      </Text>

      <View style={{ gap: spacing.md }}>
        <Input
          label="Card number"
          placeholder="•••• •••• •••• ••••"
          keyboardType="numeric"
          value={number}
          onChangeText={setNumber}
        />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Input label="Expiry" placeholder="MM/YY" keyboardType="numeric" value={expiry} onChangeText={setExpiry} />
          </View>
          <View style={{ flex: 1 }}>
            <Input label="CVC" placeholder="123" keyboardType="numeric" value={cvc} onChangeText={setCvc} />
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
        <View style={{ flex: 1 }}>
          <Button label={t('common.cancel')} variant="outline" onPress={onClose} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={t('common.save')} onPress={() => onSubmit({ number, expiry, cvc })} />
        </View>
      </View>
    </Modal>
  );
};

export default AddCardSheet;