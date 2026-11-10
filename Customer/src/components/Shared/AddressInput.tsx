// Customer/src/components/Shared/AddressInput.tsx

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  Keyboard,
  Animated,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

import { Text } from '@ui';
import { useTheme } from '@theme';
import {
  autocompletePlaces,
  fetchPlaceDetails,
  PlaceDetails,
  PlacePrediction,
} from '../../lib/places/GooglePlaces';

interface Props {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onAddressSelected: (details: PlaceDetails) => void;
  countryCode?: string;
  /** When set, the field renders a red outline + inline error. */
  error?: string;
  disabled?: boolean;
  /**
   * Increment this to retrigger the shake animation even if `error` is
   * unchanged (mirrors the pattern used by the `Field` component).
   */
  shakeKey?: number;
}

export const AddressInput: React.FC<Props> = ({
  label,
  placeholder = 'Enter your address',
  value,
  onChangeText,
  onAddressSelected,
  countryCode = 'ca',
  error,
  disabled = false,
  shakeKey,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const RED =
    (colors as any)?.danger ?? (colors as any)?.error ?? '#DC2626';

  const [suggestions, setSuggestions] = useState<PlacePrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inputHeight, setInputHeight] = useState(24);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fieldHeight = Math.max(52, Math.min(inputHeight + 24, 120));

  // ── Animated error text ────────────────────────────────────────────────
  const errorOpacity = useRef(new Animated.Value(0)).current;
  const errorHeight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(errorOpacity, {
        toValue: error ? 1 : 0,
        duration: 180,
        useNativeDriver: false,
      }),
      Animated.timing(errorHeight, {
        toValue: error ? 20 : 0,
        duration: 180,
        useNativeDriver: false,
      }),
    ]).start();
  }, [error, errorOpacity, errorHeight]);

  // ── Shake on new error ────────────────────────────────────────────────
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const lastShakeKey = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!error) return;
    // Only shake when shakeKey changes (or on first mount with an error)
    if (shakeKey !== undefined && shakeKey === lastShakeKey.current) return;
    lastShakeKey.current = shakeKey;

    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [error, shakeKey, shakeAnim]);

  // ── Search ─────────────────────────────────────────────────────────────
  const search = useCallback(
    (text: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (text.trim().length < 2) {
        setSuggestions([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      debounceRef.current = setTimeout(async () => {
        try {
          const preds = await autocompletePlaces(text, countryCode);
          setSuggestions(preds);
        } catch (err) {
          console.warn('[AddressInput] Places autocomplete error:', err);
          setSuggestions([]);
        } finally {
          setLoading(false);
        }
      }, 300);
    },
    [countryCode],
  );

  const handleChange = (text: string) => {
    onChangeText(text);
    search(text);
  };

  const handleSelect = async (p: PlacePrediction) => {
    Keyboard.dismiss();
    setSuggestions([]);
    setFocused(false);
    onChangeText(p.description);

    try {
      const details = await fetchPlaceDetails(p.place_id);
      if (details) onAddressSelected(details);
    } catch (err) {
      console.warn('[AddressInput] Place details error:', err);
    }
  };

  const showDropdown = focused && suggestions.length > 0;

  // Border priority: error > focused > default
  const borderColor = error
    ? RED
    : focused
    ? colors.primary
    : colors.border;
  const borderWidth = error ? 2 : 1;

  return (
    <View style={{ width: '100%' }}>
      {label && (
        <Text
          variant="caption"
          style={{
            marginLeft: spacing.sm,
            marginBottom: 6,
            fontWeight: '600',
            color: error ? RED : colors.textMuted,
          }}
        >
          {label}
        </Text>
      )}

      <Animated.View
        style={{
          width: '100%',
          position: 'relative',
          zIndex: 100,
          transform: [{ translateX: shakeAnim }],
        }}
      >
        {/* Address field */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 52,
            height: fieldHeight,
            borderRadius: radius.md,
            borderWidth,
            borderColor,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            opacity: disabled ? 0.6 : 1,
          }}
        >
          <Feather
            name="search"
            size={18}
            color={error ? RED : focused ? colors.primary : colors.textMuted}
            style={{ marginRight: spacing.sm, marginTop: 2 }}
          />

          <TextInput
            value={value}
            onChangeText={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 200)}
            onContentSizeChange={(event) => {
              const h = event.nativeEvent.contentSize.height;
              setInputHeight(Math.min(Math.max(h, 24), 96));
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            editable={!disabled}
            autoCorrect={false}
            autoCapitalize="words"
            multiline
            scrollEnabled={false}
            textAlign="left"
            textAlignVertical="center"
            style={{
              flex: 1,
              color: error ? RED : colors.textPrimary,
              fontFamily: 'poppins',
              fontSize: 14,
              paddingVertical: 0,
              paddingHorizontal: 0,
              textAlign: 'left',
              writingDirection: 'ltr',
              minHeight: 24,
              maxHeight: 96,
              // Ensures Android centers text vertically like iOS
              includeFontPadding: false,
            }}
          />

          {loading && (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={{ marginLeft: spacing.sm }}
            />
          )}
        </View>

        {/* Suggestions dropdown */}
        {showDropdown && (
          <View
            style={{
              position: 'absolute',
              top: fieldHeight + 4,
              left: 0,
              right: 0,
              backgroundColor: colors.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              maxHeight: 260,
              zIndex: 200,
              elevation: 12,
              overflow: 'hidden',
            }}
          >
            {suggestions.slice(0, 5).map((s, i, arr) => (
              <Pressable
                key={s.place_id}
                onPress={() => handleSelect(s)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  paddingVertical: spacing.sm + 2,
                  paddingHorizontal: spacing.md,
                  borderBottomWidth: i < arr.length - 1 ? 0.5 : 0,
                  borderBottomColor: colors.divider,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: `${colors.primary}14`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name="map-pin" size={12} color={colors.primary} />
                </View>

                <Text
                  variant="bodySmall"
                  numberOfLines={2}
                  style={{ flex: 1, fontSize: 13 }}
                >
                  {s.description}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Animated.View>

      {/* Animated inline error */}
      <Animated.View
        style={{
          height: errorHeight,
          opacity: errorOpacity,
          overflow: 'hidden',
        }}
      >
        <Text
          variant="caption"
          style={{
            color: RED,
            fontWeight: '600',
            marginLeft: spacing.sm,
            marginTop: 4,
          }}
        >
          {error || ''}
        </Text>
      </Animated.View>
    </View>
  );
};

export default AddressInput;