// Cleaner/components/Inputs/SearchSelect.tsx
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleProp,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { AntDesign, Ionicons } from '@expo/vector-icons';

import { Modal, Text } from '../../ui';
import { useTheme } from '@theme';

interface Item {
  id: number | string;
  name: string;
}

interface Props {
  label?: string;
  mt?: number;
  error?: string;
  hideError?: boolean;
  value?: Item | null;
  list: Item[];
  disabled?: boolean;
  onValueChange: (name: string, id: number | string) => void;
  custom?: boolean;
  borderError?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Shown when nothing is selected. Defaults to ''. */
  placeholder?: string;
}

const SearchSelect: React.FC<Props> = ({
  label,
  mt,
  error,
  hideError,
  value,
  list,
  disabled,
  onValueChange,
  custom,
  borderError,
  style,
  placeholder = '',
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => item.name?.toLowerCase().includes(q));
  }, [list, query]);

  const handleSelect = (item: Item) => {
    onValueChange(item.name, item.id);
    setOpen(false);
    setQuery('');
  };

  const hasSelection = !!value?.name;
  const displayText = hasSelection ? value!.name : placeholder;

  return (
    <View style={[{ marginTop: mt ?? spacing.md, flex: 1 }, style]}>
      {label ? (
        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}

      <Pressable
        onPress={() => {
          if (disabled) return;
          setOpen(true);
        }}
        disabled={disabled}
        android_ripple={disabled ? undefined : { color: colors.surfaceMuted }}
        style={{
          width: '100%',
          height: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: borderError ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text
          variant="body"
          color={hasSelection ? 'textPrimary' : 'textMuted'}
          numberOfLines={1}
          style={{ flex: 1, fontSize: 15 }}
        >
          {displayText}
        </Text>
        <AntDesign
          name="caret-down"
          size={12}
          color={custom ? colors.primary : colors.textMuted}
        />
      </Pressable>

      {!hideError && error ? (
        <Text
          variant="caption"
          color="danger"
          style={{ marginTop: 4, marginLeft: 4 }}
        >
          {error}
        </Text>
      ) : null}

      <Modal visible={open} onClose={() => setOpen(false)} variant="sheet">
        <Text variant="h3" style={{ marginBottom: spacing.sm }}>
          {label ?? 'Select'}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 10,
            marginBottom: spacing.sm,
          }}
        >
          <Ionicons
            name="search-outline"
            size={18}
            color={colors.textMuted}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={placeholder || 'Search...'}
            placeholderTextColor={colors.textMuted}
            style={{
              flex: 1,
              paddingVertical: 10,
              paddingHorizontal: 8,
              color: colors.textPrimary,
              fontFamily: theme.fonts.regular,
              fontSize: 15,
            }}
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={10}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          style={{ maxHeight: 360 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text
              variant="caption"
              color="textMuted"
              align="center"
              style={{ paddingVertical: spacing.lg }}
            >
              No results
            </Text>
          }
          renderItem={({ item }) => {
            const isSelected =
              value?.id !== undefined &&
              String(value.id) === String(item.id);
            return (
              <Pressable
                onPress={() => handleSelect(item)}
                android_ripple={{ color: colors.surfaceMuted }}
                style={({ pressed }) => ({
                  paddingVertical: 12,
                  paddingHorizontal: 10,
                  borderRadius: radius.md,
                  marginBottom: 2,
                  backgroundColor: isSelected
                    ? colors.primarySoft
                    : pressed
                    ? colors.surfaceMuted
                    : 'transparent',
                  flexDirection: 'row',
                  alignItems: 'center',
                })}
              >
                <Text
                  variant="body"
                  color={isSelected ? 'primary' : 'textPrimary'}
                  weight={isSelected ? 'semibold' : 'regular'}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {item.name}
                </Text>
                {isSelected ? (
                  <Ionicons
                    name="checkmark"
                    size={18}
                    color={colors.primary}
                  />
                ) : null}
              </Pressable>
            );
          }}
        />
      </Modal>
    </View>
  );
};

export default SearchSelect;