// Cleaner/components/Auth/steps/AddressHelperModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Modal, Text, Button, Input } from '../../../ui';
import { useTheme } from '@theme';
import {
  autocompletePlaces,
  fetchPlaceDetails,
  PlacePrediction,
} from '../../../lib/places/GooglePlaces';

interface Props {
  visible: boolean;
  initial?: string;
  countryCode: string;
  onClose: () => void;
  onConfirm: (fullAddress: string) => void;
}

const AddressHelperModal: React.FC<Props> = ({
  visible, initial, countryCode, onClose, onConfirm,
}) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;

  const [query, setQuery] = useState(initial ?? '');
  const [unit, setUnit] = useState('');
  const [suggestions, setSuggestions] = useState<PlacePrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    if (!visible) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    debounceRef.current = setTimeout(async () => {
      try {
        const preds = await autocompletePlaces(trimmed, countryCode.toLowerCase());
        setSuggestions(preds);
      } catch (e) {
        setSuggestions([]);
        setError(t('addressHelper.suggestions_error', { defaultValue: 'Could not load suggestions.' }));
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
      setError(t('addressHelper.details_error', { defaultValue: 'Could not fetch address details.' }));
    } finally {
      setResolving(false);
    }
  };

  const confirm = () => {
    const value = query.trim();
    if (!value) return;
    const unitPart = unit.trim() ? `${unit.trim()}-` : '';
    const fullAddress = unitPart
      ? value.startsWith(unitPart) ? value : `${unitPart}${value}`
      : value;
    Keyboard.dismiss();
    onConfirm(fullAddress);
  };

  const showSuggestions = query.trim().length >= 2;

  return (
    <Modal visible={visible} onClose={onClose} variant="sheet">
      <Text variant="h3" style={{ marginBottom: 4 }}>
        {t('addressHelper.title', { defaultValue: 'Enter your address' })}
      </Text>
      <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.md }}>
        {t('addressHelper.subtitle', { defaultValue: 'Start typing to get suggestions' })}
      </Text>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: 340 }}
      >
        <Input
          label={t('addressHelper.unit_label', { defaultValue: 'Unit / Apt (optional)' })}
          placeholder={t('addressHelper.unit_placeholder', { defaultValue: 'e.g. 12B' })}
          value={unit}
          onChangeText={setUnit}
        />

        <Input
          label={t('addressHelper.address_label', { defaultValue: 'Address' })}
          placeholder={t('addressHelper.address_placeholder', { defaultValue: 'Street address' })}
          leftIcon="search"
          value={query}
          onChangeText={setQuery}
        />

        {showSuggestions ? (
          <View
            style={{
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: 'hidden',
              marginBottom: spacing.md,
            }}
          >
            {loading ? (
              <View style={{ paddingVertical: spacing.md, flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text variant="caption" color="textMuted">
                  {t('addressHelper.searching', { defaultValue: 'Searching…' })}
                </Text>
              </View>
            ) : error ? (
              <View style={{ padding: spacing.md }}>
                <Text variant="caption" color="danger">{error}</Text>
              </View>
            ) : suggestions.length === 0 ? (
              <View style={{ padding: spacing.md }}>
                <Text variant="caption" color="textMuted">
                  {t('addressHelper.no_matches', { defaultValue: 'No matches.' })}
                </Text>
              </View>
            ) : (
              suggestions.slice(0, 5).map((s, i, arr) => (
                <Pressable
                  key={s.place_id}
                  onPress={() => pickSuggestion(s)}
                  disabled={resolving}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.md,
                    borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                    borderBottomColor: colors.divider,
                    opacity: resolving ? 0.6 : 1,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather name="map-pin" size={14} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodySmall" weight="semibold" numberOfLines={1}>
                      {s.structured_formatting?.main_text ?? s.description}
                    </Text>
                    {s.structured_formatting?.secondary_text ? (
                      <Text variant="caption" color="textMuted" numberOfLines={1}>
                        {s.structured_formatting.secondary_text}
                      </Text>
                    ) : null}
                  </View>
                  {resolving ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="chevron-right" size={14} color={colors.textMuted} />}
                </Pressable>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      <Button
        label={
          resolving
            ? t('addressHelper.resolving', { defaultValue: 'Resolving…' })
            : t('addressHelper.use_address', { defaultValue: 'Use this address' })
        }
        onPress={confirm}
        disabled={!query.trim() || resolving}
        loading={resolving}
        size="md"
        fullWidth
      />
      <Button
        label={t('addressHelper.cancel', { defaultValue: 'Cancel' })}
        variant="ghost"
        onPress={onClose}
        size="sm"
        fullWidth
        style={{ marginTop: spacing.xs }}
      />
    </Modal>
  );
};

export default AddressHelperModal;