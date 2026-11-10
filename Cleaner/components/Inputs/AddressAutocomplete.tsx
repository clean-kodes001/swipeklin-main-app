// Cleaner/components/Inputs/AddressAutocomplete.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, StyleProp, View, ViewStyle } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import googleLocation from '../../../googleLocation.json';

const GOOGLE_API_KEY = googleLocation.APIkey;

interface Props {
  label?: string;
  value?: string;
  onChangeText?: (t: string) => void;
  onAddressSelected?: (data: any) => void;
  error?: string;
  hideError?: boolean;
  mainStyles?: StyleProp<ViewStyle>;
  placeholder?: string;
  mt?: number;
  disabled?: boolean;
}

const AddressAutocomplete: React.FC<Props> = ({
  label,
  value,
  onChangeText,
  onAddressSelected,
  error,
  hideError,
  mainStyles,
  placeholder,
  mt,
  disabled,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const ref = useRef<any>(null);
  const [isFocused, setIsFocused] = useState(false);
  const userHasInteractedRef = useRef(false);
  const initialValueRef = useRef(value || '');
  const currentTextRef = useRef(value || '');

  const onChangeTextRef = useRef(onChangeText);
  useEffect(() => {
    onChangeTextRef.current = onChangeText;
  });

  useEffect(() => {
    if (value !== undefined && value !== currentTextRef.current) {
      currentTextRef.current = value;
      if (ref.current && typeof ref.current.setAddressText === 'function') {
        ref.current.setAddressText(value);
      }
    }
  }, [value]);

  useEffect(() => {
    const initialText = currentTextRef.current;
    if (initialText && initialText.trim() !== '' && ref.current) {
      const setTextOnRef = () => {
        if (ref.current) {
          if (typeof ref.current.setAddressText === 'function') {
            ref.current.setAddressText(initialText);
          }
          if (
            ref.current._textInput &&
            typeof ref.current._textInput.setNativeProps === 'function'
          ) {
            ref.current._textInput.setNativeProps({ text: initialText });
          }
        }
      };
      const timer1 = setTimeout(setTextOnRef, 300);
      const timer2 = setTimeout(setTextOnRef, 800);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, []);

  const handleAddressSelect = useCallback(
    (data: any, details: any = null) => {
      if (!details) {
        userHasInteractedRef.current = true;
        currentTextRef.current = data.description;
        onChangeTextRef.current?.(data.description);
        Keyboard.dismiss();
        return;
      }

      const addressComponents = details.address_components || [];
      let postalCode = '';
      let city = '';
      let province = '';
      let provinceShort = '';
      let country = '';

      addressComponents.forEach((component: any) => {
        const types = component.types || [];
        if (types.includes('postal_code')) postalCode = component.long_name;
        if (
          types.includes('locality') ||
          types.includes('administrative_area_level_2')
        )
          city = component.long_name;
        if (types.includes('administrative_area_level_1')) {
          province = component.long_name;
          provinceShort = component.short_name;
        }
        if (types.includes('country')) country = component.short_name;
      });

      const addressData = {
        formatted_address: data.description,
        postal_code: postalCode,
        city,
        province,
        province_short: provinceShort,
        country,
        coordinates: {
          lat: details.geometry?.location?.lat,
          lng: details.geometry?.location?.lng,
        },
      };

      userHasInteractedRef.current = true;
      currentTextRef.current = data.description;
      onChangeTextRef.current?.(data.description);
      onAddressSelected?.(addressData);
      Keyboard.dismiss();
    },
    [onAddressSelected],
  );

  const borderColor = error
    ? colors.danger
    : isFocused
    ? colors.primary
    : colors.border;

  const query = useMemo(
    () => ({
      key: GOOGLE_API_KEY,
      language: 'en',
      components: 'country:ca',
    }),
    [],
  );

  const textInputProps = useMemo(
    () => ({
      editable: !disabled,
      onFocus: () => setIsFocused(true),
      onBlur: () => {
        setIsFocused(false);
        Keyboard.dismiss();
      },
      onChangeText: (inputText: string) => {
        currentTextRef.current = inputText;
        if (inputText.trim() !== initialValueRef.current.trim()) {
          userHasInteractedRef.current = true;
        }
        onChangeTextRef.current?.(inputText);
      },
      placeholderTextColor: colors.textMuted,
    }),
    [disabled, colors.textMuted],
  );

  const googlePlacesStyles = useMemo(
    () => ({
      container: { flex: 0, zIndex: 9999, position: 'relative' as const },
      textInputContainer: {
        backgroundColor: 'transparent',
        borderTopWidth: 0,
        borderBottomWidth: 0,
        paddingHorizontal: 0,
        marginHorizontal: 0,
      },
      textInput: {
        backgroundColor: colors.surface,
        borderColor,
        borderWidth: 1,
        borderRadius: radius.md,
        height: 52,
        paddingHorizontal: 14,
        color: colors.textPrimary,
        fontSize: 15,
        fontFamily: theme.fonts.regular,
      },
      listView: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        marginTop: 4,
        elevation: Platform.OS === 'android' ? 3 : 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: theme.isDark ? 0 : 0.06,
        shadowRadius: 4,
        maxHeight: 240,
        zIndex: 99999,
        position: 'absolute' as const,
        top: 56,
        left: 0,
        right: 0,
      },
      row: { padding: 12, minHeight: 44 },
      description: { color: colors.textPrimary },
      predefinedPlacesDescription: { color: colors.textPrimary },
    }),
    [borderColor, colors, radius, theme],
  );

  return (
    <View
      style={[
        { marginTop: mt ?? spacing.md, width: '100%', zIndex: 9999, position: 'relative' },
        mainStyles,
      ]}
    >
      {label ? (
        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}

      <GooglePlacesAutocomplete
        ref={ref}
        placeholder={placeholder ?? t('profile.placeholder_address')}
        textInputProps={textInputProps}
        onPress={handleAddressSelect}
        styles={googlePlacesStyles as any}
        onFail={err => console.warn('Google Places error:', err)}
        fetchDetails
        query={query}
        debounce={300}
        minLength={2}
        enablePoweredByContainer={false}
        listViewDisplayed="auto"
        suppressDefaultStyles={false}
        enableHighAccuracyLocation={false}
        filterReverseGeocodingByTypes={['locality', 'administrative_area_level_3']}
        predefinedPlaces={[]}
        predefinedPlacesAlwaysVisible={false}
        keyboardShouldPersistTaps="always"
        nestedScrollEnabled
        timeout={10000}
      />

      {!hideError && error ? (
        <Text variant="caption" color="danger" style={{ marginTop: 4, marginLeft: 4 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default AddressAutocomplete;