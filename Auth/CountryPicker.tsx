// src/components/Auth/CountryPicker.tsx
import React from 'react';
import { TouchableOpacity, FlatList, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTranslation } from '../Customer/src/i18n';
import { Text, Modal } from '../Customer/src/ui';
import { useTheme } from '../Customer/src/theme';
import { COUNTRIES, Country } from '../Customer/src/domain/constants/countries';

interface CountryPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (c: Country) => void;
}

export const CountryPicker: React.FC<CountryPickerProps> = ({
  visible,
  onClose,
  onSelect,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  return (
    <Modal statusBarTranslucent visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" align="center" style={{ marginBottom: spacing.md }}>
        {t('auth.country_picker.title')}
      </Text>
      <FlatList
        data={COUNTRIES}
        keyExtractor={(c) => c.code}
        style={{ maxHeight: 420 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => {
              onSelect(item);
              onClose();
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: spacing.md,
              borderBottomWidth: 1,
              borderBottomColor: colors.divider,
            }}
          >
            <Text style={{ fontSize: 22, marginRight: spacing.md }}>{item.flag}</Text>
            <Text variant="body" style={{ flex: 1 }}>{item.name}</Text>
            <Text variant="bodySmall" color="textSecondary">{item.dial}</Text>
          </TouchableOpacity>
        )}
      />
    </Modal>
  );
};

export default CountryPicker;