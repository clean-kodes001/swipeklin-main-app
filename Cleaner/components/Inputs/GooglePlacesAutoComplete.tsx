// Cleaner/components/Inputs/GooglePlacesAutoComplete.tsx
import React, { useRef } from 'react';
import { View } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@theme';
import { showToast } from '../../utils/showToast';

interface Props {
  handleAddressChanged: (data: {
    formatted_address: string;
    lng: number;
    lat: number;
  }) => void;
  bottomSheetRef?: any;
}

const GooglePlacesInput: React.FC<Props> = ({ handleAddressChanged }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, radius } = theme;
  const ref = useRef<any>(null);

  return (
    <View style={{ flex: 1 }}>
      <GooglePlacesAutocomplete
        ref={ref}
        placeholder={t('googlePlaces.search_placeholder')}
        onPress={(data, details: any = null) => {
          if (!details) return;
          handleAddressChanged({
            formatted_address: data.description,
            lng: details.geometry.location.lng,
            lat: details.geometry.location.lat,
          });
        }}
        keyboardShouldPersistTaps="handled"
        styles={{
          textInputContainer: {
            marginHorizontal: 12,
            marginTop: 20,
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            borderBottomWidth: 0,
          },
          textInput: {
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.md,
            color: colors.textPrimary,
            backgroundColor: colors.surface,
            fontFamily: theme.fonts.regular,
          },
          predefinedPlacesDescription: { color: colors.textPrimary },
          listView: {
            backgroundColor: colors.surface,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
          },
          row: { backgroundColor: colors.surface },
          description: { color: colors.textPrimary },
        }}
        onFail={() => showToast({ type: 0, message: t('googlePlaces.error_fetching') })}
        fetchDetails
        nearbyPlacesAPI="GooglePlacesSearch"
        query={{
          key: 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0',
          language: 'en',
        }}
      />
    </View>
  );
};

export default GooglePlacesInput;