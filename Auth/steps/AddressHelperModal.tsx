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
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, Button, Input } from '../../Customer/src/ui';
import { useAppTranslation } from '../../Customer/src/i18n';
import {
  autocompletePlaces,
  fetchPlaceDetails,
  PlacePrediction,
} from '../../Customer/src/lib/places/GooglePlaces';
import { useTheme } from '@theme';

interface Props {
  visible: boolean;
  initial?: string;
  countryCode: string;
  onClose: () => void;
  onConfirm: (fullAddress: string) => void;
}

const AddressHelperModal: React.FC<Props> = ({
  visible,
  initial,
  countryCode,
  onClose,
  onConfirm,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState(initial ?? '');
  const [unit, setUnit] = useState('');
  const [suggestions, setSuggestions] = useState<PlacePrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset when the modal re-opens
  useEffect(() => {
    if (visible) {
      setQuery(initial ?? '');
      setUnit('');
      setSuggestions([]);
      setError(null);
      setLoading(false);
      setResolving(false);
    }
  }, [visible, initial]);

  // Keyboard tracking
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

  // Debounced Places autocomplete
  useEffect(() => {
    if (!visible) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    debounceRef.current = setTimeout(async () => {
      try {
        const preds = await autocompletePlaces(
          trimmed,
          countryCode.toLowerCase(),
        );
        setSuggestions(preds);
      } catch (e) {
        setSuggestions([]);
        setError(
          t('addressHelper.suggestions_error', {
            defaultValue:
              'Could not load suggestions. Check your connection.',
          }),
        );
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, countryCode, visible, t]);

  const pickSuggestion = async (p: PlacePrediction) => {
    Keyboard.dismiss();
    setResolving(true);
    setError(null);

    try {
      const details = await fetchPlaceDetails(p.place_id);
      const formatted = details?.formatted_address ?? p.description;
      const unitPart = unit.trim() ? `${unit.trim()}-` : '';
      const fullAddress = unitPart ? `${unitPart}${formatted}` : formatted;
      setQuery(fullAddress);
      setSuggestions([]);
      onConfirm(fullAddress);
    } catch (e) {
      setError(
        t('addressHelper.details_error', {
          defaultValue: 'Could not fetch address details. Please try again.',
        }),
      );
    } finally {
      setResolving(false);
    }
  };

  const confirm = () => {
    const value = query.trim();
    if (!value) return;
    const unitPart = unit.trim() ? `${unit.trim()}-` : '';
    const fullAddress = unitPart
      ? value.startsWith(unitPart)
        ? value
        : `${unitPart}${value}`
      : value;
    Keyboard.dismiss();
    onConfirm(fullAddress);
  };

  const sheetBottomOffset = Math.max(keyboardHeight, insets.bottom);
  const showSuggestions = query.trim().length >= 2;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        />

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

          <View
            style={{
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm,
            }}
          >
            <Text variant="h3" style={{ fontSize: 16, marginBottom: 4 }}>
              {t('addressHelper.title', { defaultValue: 'Enter your address' })}
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 11 }}
            >
              {t('addressHelper.subtitle', {
                defaultValue: 'Start typing to get suggestions',
              })}
            </Text>
          </View>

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
              label={t('addressHelper.unit_label', {
                defaultValue: 'Unit / Apt (optional)',
              })}
              placeholder={t('addressHelper.unit_placeholder', {
                defaultValue: 'e.g. 12B',
              })}
              value={unit}
              onChangeText={setUnit}
              containerStyle={{ marginBottom: spacing.sm }}
            />

            <Input
              label={t('addressHelper.address_label', {
                defaultValue: 'Address',
              })}
              placeholder={t('addressHelper.address_placeholder', {
                defaultValue: 'Street address',
              })}
              leftIcon="search"
              value={query}
              onChangeText={setQuery}
              containerStyle={{ marginBottom: spacing.sm }}
            />

            {showSuggestions && (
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
                  {t('addressHelper.suggestions', {
                    defaultValue: 'Suggestions',
                  })}
                </Text>

                <View
                  style={{
                    borderRadius: radius.md,
                    borderWidth: 0.5,
                    borderColor: colors.border,
                    overflow: 'hidden',
                  }}
                >
                  {/* Loading */}
                  {loading && (
                    <View
                      style={{
                        paddingVertical: spacing.md,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        gap: spacing.sm,
                      }}
                    >
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text
                        variant="caption"
                        color="textMuted"
                        style={{ fontSize: 12 }}
                      >
                        {t('addressHelper.searching', {
                          defaultValue: 'Searching…',
                        })}
                      </Text>
                    </View>
                  )}

                  {/* Error */}
                  {!loading && error && (
                    <View
                      style={{
                        paddingVertical: spacing.md,
                        paddingHorizontal: spacing.md,
                      }}
                    >
                      <Text
                        variant="caption"
                        color="danger"
                        style={{ fontSize: 12 }}
                      >
                        {error}
                      </Text>
                    </View>
                  )}

                  {/* Empty */}
                  {!loading &&
                    !error &&
                    suggestions.length === 0 &&
                    query.trim().length >= 2 && (
                      <View
                        style={{
                          paddingVertical: spacing.md,
                          paddingHorizontal: spacing.md,
                        }}
                      >
                        <Text
                          variant="caption"
                          color="textMuted"
                          style={{ fontSize: 12 }}
                        >
                          {t('addressHelper.no_matches', {
                            defaultValue:
                              'No matches. Keep typing or use this address as is.',
                          })}
                        </Text>
                      </View>
                    )}

                  {/* Suggestions */}
                  {!loading &&
                    !error &&
                    suggestions.slice(0, 5).map((s, i, arr) => (
                      <Pressable
                        key={s.place_id}
                        onPress={() => pickSuggestion(s)}
                        disabled={resolving}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: spacing.sm,
                          paddingVertical: spacing.sm + 2,
                          paddingHorizontal: spacing.md,
                          borderBottomWidth: i < arr.length - 1 ? 0.5 : 0,
                          borderBottomColor: colors.divider,
                          opacity: resolving ? 0.6 : 1,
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
                            {s.structured_formatting?.main_text ??
                              s.description}
                          </Text>
                          {s.structured_formatting?.secondary_text && (
                            <Text
                              variant="caption"
                              color="textMuted"
                              numberOfLines={1}
                              style={{ fontSize: 11, marginTop: 1 }}
                            >
                              {s.structured_formatting.secondary_text}
                            </Text>
                          )}
                        </View>
                        {resolving ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.primary}
                          />
                        ) : (
                          <Feather
                            name="chevron-right"
                            size={14}
                            color={colors.textMuted}
                          />
                        )}
                      </Pressable>
                    ))}
                </View>
              </View>
            )}
          </ScrollView>

          <View style={{ paddingHorizontal: spacing.md }}>
            <Button
              label={
                resolving
                  ? t('addressHelper.resolving', { defaultValue: 'Resolving…' })
                  : t('addressHelper.use_address', {
                      defaultValue: 'Use this address',
                    })
              }
              onPress={confirm}
              disabled={!query.trim() || resolving}
              loading={resolving}
              size="md"
            />
            <Button
              label={t('addressHelper.cancel', { defaultValue: 'Cancel' })}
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