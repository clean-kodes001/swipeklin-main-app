// src/components/Auth/steps/DropdownSheet.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Modal,
  Pressable,
  FlatList,
  TextInput,
  Keyboard,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../Customer/src/theme';
import { Text } from '../../Customer/src/ui';

interface Option {
  value: string;
  label: string;
}

interface Props {
  visible: boolean;
  title: string;
  options: Option[];
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  bottomInset?: number;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

const ROW_HEIGHT = 48;
const HEADER_HEIGHT = 60;
const SEARCH_HEIGHT = 56;
const HANDLE_HEIGHT = 20;
const PADDING_BOTTOM = 16;

const MIN_VISIBLE_ROWS = 3; // always show at least 3 rows
const MAX_VISIBLE_ROWS = 8; // cap at 8 rows before scrolling

const DropdownSheet: React.FC<Props> = ({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
  bottomInset = 0,
  searchable = false,
  searchPlaceholder = 'Search…',
  emptyText = 'No results',
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();
  const { height: SCREEN_H } = useWindowDimensions();

  const [query, setQuery] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  // Track keyboard height
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const h = e.endCoordinates?.height ?? 0;
      if (h > 100) setKeyboardHeight(h);
    };
    const onHide = () => setKeyboardHeight(0);

    const s = Keyboard.addListener(showEvent, onShow);
    const h = Keyboard.addListener(hideEvent, onHide);

    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  // ── Dynamic height based on visible row count ─────────
  const rowsCount = Math.max(filtered.length, 1);
  const clampedRows = Math.max(
    MIN_VISIBLE_ROWS,
    Math.min(rowsCount, MAX_VISIBLE_ROWS),
  );

  // The sheet grows to fit its content, clamped between min and max rows
  const listHeight = clampedRows * ROW_HEIGHT;
  const baseHeight =
    HANDLE_HEIGHT +
    HEADER_HEIGHT +
    (searchable ? SEARCH_HEIGHT : 0) +
    listHeight +
    PADDING_BOTTOM;

  // Cap so sheet + keyboard fits on screen
  const availableHeight = SCREEN_H - keyboardHeight - insets.top - 24;
  const sheetHeight = Math.min(baseHeight, availableHeight);

  // Push sheet above keyboard
  const keyboardOffset = Math.max(keyboardHeight, insets.bottom);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        />

        <View
          style={{
            height: sheetHeight,
            marginBottom: keyboardOffset,
            backgroundColor: colors.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            overflow: 'hidden',
          }}
        >
          {/* Handle */}
          <View
            style={{
              width: 36,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.border,
              alignSelf: 'center',
              marginTop: spacing.sm,
              marginBottom: spacing.sm,
            }}
          />

          {/* Title + count */}
          <View
            style={{
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text variant="h3" style={{ fontSize: 16 }}>
              {title}
            </Text>
            {filtered.length !== options.length && (
              <Text
                variant="caption"
                color="textMuted"
                style={{ fontSize: 11 }}
              >
                {filtered.length} of {options.length}
              </Text>
            )}
          </View>

          {/* Search */}
          {searchable && (
            <View
              style={{
                marginHorizontal: spacing.md,
                marginBottom: spacing.sm,
                flexDirection: 'row',
                alignItems: 'center',
                height: 44,
                borderRadius: radius.md ?? 10,
                backgroundColor: colors.surfaceMuted ?? `${colors.primary}0A`,
                paddingHorizontal: spacing.sm + 2,
                gap: spacing.xs,
              }}
            >
              <Feather name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={colors.textMuted}
                autoCorrect={false}
                autoCapitalize="none"
                style={{
                  flex: 1,
                  fontSize: 14,
                  fontFamily: 'poppins',
                  color: colors.textPrimary,
                  paddingVertical: 0,
                }}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Feather name="x" size={16} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          )}

          {/* List — scrolls inside the fixed-height sheet */}
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: spacing.md }}
            getItemLayout={(_, i) => ({
              length: ROW_HEIGHT,
              offset: ROW_HEIGHT * i,
              index: i,
            })}
            ListEmptyComponent={
              <View
                style={{
                  paddingVertical: spacing.lg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="search" size={24} color={colors.textMuted} />
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{ marginTop: spacing.sm, fontSize: 12 }}
                >
                  {emptyText}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const active = item.value === selected;
              return (
                <Pressable
                  onPress={() => {
                    Keyboard.dismiss();
                    onSelect(item.value);
                    onClose();
                  }}
                  style={{
                    height: ROW_HEIGHT,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: spacing.md,
                    backgroundColor: active
                      ? `${colors.primary}0F`
                      : 'transparent',
                    marginHorizontal: spacing.sm,
                    borderRadius: radius.md,
                    marginBottom: 2,
                  }}
                >
                  <Text
                    variant="body"
                    color={active ? 'primary' : 'textPrimary'}
                    style={{
                      flex: 1,
                      fontWeight: active ? '600' : '400',
                    }}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {active && (
                    <Feather name="check" size={16} color={colors.primary} />
                  )}
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
};

// Required for absoluteFillObject
import { StyleSheet } from 'react-native';

export default DropdownSheet;