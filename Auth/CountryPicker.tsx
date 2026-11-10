// Customer/src/components/Auth/CountryPicker.tsx
import React, { useMemo } from 'react';
import { TouchableOpacity, FlatList, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSelector } from 'react-redux';

import { useAppTranslation } from '../Customer/src/i18n';
import { Text, Modal } from '../Customer/src/ui';
import { COUNTRIES, Country } from '../Customer/src/domain/constants/countries';
import { RootState } from '../Customer/src/state/slices/rootReducer';
import { useTheme } from '@theme';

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
  const { colors, spacing } = theme;

  const { unAuthenticated } = useSelector((s: RootState) => s.data);

  // If the backend ships a country list, use it (mapped to the local shape);
  // otherwise fall back to the built-in constants so the picker still works
  // during onboarding before the initial bootstrap completes.
  const list: Country[] = useMemo(() => {
    const fromApi = unAuthenticated?.countries;
    if (Array.isArray(fromApi) && fromApi.length > 0) {
      return fromApi.map((c: any) => ({
        code: String(c.code ?? c.iso2 ?? c.sortname ?? c.name?.[0]?.toUpperCase() ?? ''),
        name: String(c.name ?? ''),
        dial: String(c.dial ?? c.phonecode ?? ''),
        flag: c.flag ?? '',
      }));
    }
    return COUNTRIES;
  }, [unAuthenticated]);

  return (
    <Modal statusBarTranslucent visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" align="center" style={{ marginBottom: spacing.md }}>
        {t('auth.country_picker.title')}
      </Text>
      <FlatList
        data={list}
        keyExtractor={c => c.code || c.name}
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
            <Text style={{ fontSize: 22, marginRight: spacing.md }}>
              {item.flag}
            </Text>
            <Text variant="body" style={{ flex: 1 }}>
              {item.name}
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {item.dial}
            </Text>
          </TouchableOpacity>
        )}
      />
    </Modal>
  );
};

export default CountryPicker;