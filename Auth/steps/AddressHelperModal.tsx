// src/components/Auth/steps/AddressHelperModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  Keyboard,
  KeyboardEvent,
  Animated,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../Customer/src/theme';
import { Text, Button, Input } from '../../Customer/src/ui';

interface Props {
  visible: boolean;
  initial?: string;
  countryCode: string;
  onClose: () => void;
  onConfirm: (fullAddress: string) => void;
}

const MOCK_SUGGESTIONS = [
  { id: '1', line1: '45 Harbour St', line2: 'Toronto, ON M5J 2G4' },
  { id: '2', line1: '100 King St W', line2: 'Toronto, ON M5X 1A9' },
  { id: '3', line1: '88 Queen St E', line2: 'Toronto, ON M5C 1S6' },
  { id: '4', line1: '12 Yonge St', line2: 'Toronto, ON M5E 1X7' },
  { id: '5', line1: '250 Front St W', line2: 'Toronto, ON M5V 3L1' },
];

const AddressHelperModal: React.FC<Props> = ({
  visible,
  initial,
  countryCode,
  onClose,
  onConfirm,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState(initial ?? '');
  const [unit, setUnit] = useState('');

  // Keyboard height tracking
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (visible) {
      setQuery(initial ?? '');
      setUnit('');
    }
  }, [visible, initial]);

  // Listen to keyboard events
  useEffect(() => {
    const onShow = (e: KeyboardEvent) => {
      setKeyboardHeight(e.endCoordinates.height);
    };
    const onHide = () => {
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      onShow,
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      onHide,
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const suggestions =
    query.length > 0
      ? MOCK_SUGGESTIONS.filter(
          (s) =>
            s.line1.toLowerCase().includes(query.toLowerCase()) ||
            s.line2.toLowerCase().includes(query.toLowerCase()),
        )
      : MOCK_SUGGESTIONS;

  const pickSuggestion = (line1: string, line2: string) => {
    const unitPart = unit.trim() ? `${unit.trim()}-` : '';
    setQuery(`${unitPart}${line1}, ${line2}`);
    Keyboard.dismiss();
  };

  const confirm = () => {
    if (query.trim()) {
      Keyboard.dismiss();
      onConfirm(query.trim());
    }
  };

  // Sheet sits above keyboard when open
  const sheetBottomOffset = Math.max(keyboardHeight, insets.bottom);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        />

        {/* Sheet — paddingBottom moves it above keyboard */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingTop: spacing.sm,
            paddingBottom: sheetBottomOffset,
            maxHeight: '90%',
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
              marginBottom: spacing.md,
            }}
          />

          {/* Header */}
          <View
            style={{
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm,
            }}
          >
            <Text variant="h3" style={{ fontSize: 16, marginBottom: 4 }}>
              Enter your address
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 11 }}
            >
              Start typing to get suggestions
            </Text>
          </View>

          {/* Scrollable fields + suggestions */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 340 }}
            contentContainerStyle={{
              paddingHorizontal: spacing.md,
              paddingBottom: spacing.sm,
            }}
          >
            <Input
              label="Unit / Apt (optional)"
              placeholder="e.g. 12B"
              value={unit}
              onChangeText={setUnit}
              containerStyle={{ marginBottom: spacing.sm }}
            />

            <Input
              label="Address"
              placeholder="Street address"
              leftIcon="search"
              value={query}
              onChangeText={setQuery}
              containerStyle={{ marginBottom: spacing.md }}
            />

            {query.length > 0 && suggestions.length > 0 && (
              <View style={{ marginBottom: spacing.md }}>
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{
                    fontSize: 10,
                    textTransform: 'uppercase',
                    letterSpacing: 0.6,
                    fontWeight: '600',
                    marginBottom: spacing.xs,
                  }}
                >
                  Suggestions
                </Text>
                <View
                  style={{
                    borderRadius: radius.md,
                    borderWidth: 0.5,
                    borderColor: colors.border,
                    overflow: 'hidden',
                  }}
                >
                  {suggestions.slice(0, 5).map((s, i) => (
                    <Pressable
                      key={s.id}
                      onPress={() => pickSuggestion(s.line1, s.line2)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: spacing.sm,
                        paddingVertical: spacing.sm + 2,
                        paddingHorizontal: spacing.md,
                        borderBottomWidth:
                          i < suggestions.slice(0, 5).length - 1 ? 0.5 : 0,
                        borderBottomColor: colors.divider,
                      }}
                    >
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: `${colors.primary}14`,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Feather
                          name="map-pin"
                          size={14}
                          color={colors.primary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          variant="bodySmall"
                          numberOfLines={1}
                          style={{ fontSize: 13, fontWeight: '600' }}
                        >
                          {s.line1}
                        </Text>
                        <Text
                          variant="caption"
                          color="textMuted"
                          numberOfLines={1}
                          style={{ fontSize: 11, marginTop: 1 }}
                        >
                          {s.line2}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={14}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Actions — pinned above keyboard via sheetBottomOffset padding */}
          <View style={{ paddingHorizontal: spacing.md }}>
            <Button
              label="Use this address"
              onPress={confirm}
              disabled={!query.trim()}
              size="md"
            />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={onClose}
              size="sm"
              style={{ marginTop: spacing.xs }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default AddressHelperModal;