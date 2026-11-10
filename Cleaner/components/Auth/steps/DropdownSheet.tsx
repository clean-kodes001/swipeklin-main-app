// Cleaner/components/Auth/steps/DropdownSheet.tsx
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Modal, Text, Input } from '../../../ui';
import { useTheme } from '@theme';

interface Option { value: string; label: string }
interface Props {
  visible: boolean;
  title: string;
  options: Option[];
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  searchable?: boolean;
  emptyText?: string;
}

const DropdownSheet: React.FC<Props> = ({
  visible, title, options, selected, onSelect, onClose, searchable, emptyText,
}) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(o => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <Modal visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" style={{ marginBottom: theme.spacing.sm }}>{title}</Text>

      {searchable ? (
        <Input
          placeholder={t('common.search', { defaultValue: 'Search…' })}
          leftIcon="search"
          value={query}
          onChangeText={setQuery}
          containerStyle={{ marginBottom: theme.spacing.sm }}
        />
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={o => o.value}
        style={{ maxHeight: 340 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text variant="caption" color="textMuted" align="center" style={{ paddingVertical: theme.spacing.lg }}>
            {emptyText ?? t('common.no_results', { defaultValue: 'No results' })}
          </Text>
        }
        renderItem={({ item }) => {
          const active = item.value === selected;
          return (
            <Pressable
              onPress={() => { onSelect(item.value); onClose(); }}
              style={({ pressed }) => ({
                paddingVertical: theme.spacing.md,
                paddingHorizontal: theme.spacing.sm,
                backgroundColor: active ? theme.colors.primarySoft : pressed ? theme.colors.surfaceMuted : 'transparent',
                borderRadius: theme.radius.md,
                marginBottom: 2,
                flexDirection: 'row',
                alignItems: 'center',
              })}
            >
              <Text variant="body" color={active ? 'primary' : 'textPrimary'} weight={active ? 'semibold' : 'regular'} style={{ flex: 1 }} numberOfLines={1}>
                {item.label}
              </Text>
              {active ? <Feather name="check" size={16} color={theme.colors.primary} /> : null}
            </Pressable>
          );
        }}
      />
    </Modal>
  );
};

export default DropdownSheet;