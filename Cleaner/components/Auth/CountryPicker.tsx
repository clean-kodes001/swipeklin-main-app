// Cleaner/components/Auth/CountryPicker.tsx
import React, { useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { RootState } from '@/Cleaner/store/store';
import Country from '@/Cleaner/domain/models/country';
import COUNTRIES from '@/Cleaner/domain/constants/countries';
import { Input, Modal, Text } from '@/Cleaner/ui';
import { useTheme } from '@theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (c: Country) => void;
}

export const CountryPicker: React.FC<Props> = ({
  visible,
  onClose,
  onSelect,
}) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [query, setQuery] = React.useState('');

  const apiCountries = useSelector(
    (s: RootState) => (s.data as any).unAuthenticated?.countries,
  );

  const list: Country[] = useMemo(() => {
    if (Array.isArray(apiCountries) && apiCountries.length > 0) {
      return apiCountries.map((c: any) => ({
        code: String(c.code ?? c.iso2 ?? c.iso ?? ''),
        name: String(c.name ?? ''),
        dial: String(c.dial ?? c.phonecode ?? ''),
        flag: c.flag ?? '',
      }));
    }
    return COUNTRIES;
  }, [apiCountries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      c =>
        c.name.toLowerCase().includes(q) || c.dial.includes(q),
    );
  }, [list, query]);

  return (
    <Modal visible={visible} onClose={onClose} variant="sheet">
      <Text
        variant="h3"
        color="textPrimary"
        align="center"
        style={{ marginBottom: theme.spacing.md }}
      >
        {t('auth.country_picker.title', { defaultValue: 'Select country' })}
      </Text>

      <Input
        placeholder={t('common.search', { defaultValue: 'Search…' })}
        leftIcon="search"
        value={query}
        onChangeText={setQuery}
        containerStyle={{ marginBottom: theme.spacing.sm }}
      />

      <FlatList
        data={filtered}
        keyExtractor={c => c.code || c.name}
        style={{ maxHeight: 380 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              onSelect(item);
              onClose();
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: theme.spacing.md,
              borderBottomWidth: 1,
              borderBottomColor: theme.colors.divider,
              backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
            })}
          >
            <Text style={{ fontSize: 22, marginRight: theme.spacing.md }}>
              {item.flag}
            </Text>
            <Text variant="body" color="textPrimary" style={{ flex: 1 }}>
              {item.name}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {item.dial}
            </Text>
          </Pressable>
        )}
      />
    </Modal>
  );
};

export default CountryPicker;