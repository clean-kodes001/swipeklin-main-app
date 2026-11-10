// Cleaner/components/Inputs/TextInputField.tsx
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import TextInputFieldRender from './TextInputFieldRender';

interface Props {
  label?: string;
  value?: string;
  onChangeText?: (t: string) => void;
  onChange?: (e: any) => void;
  onChangeCountry?: (c: any) => void;
  placeholder?: string;
  keyboardType?: any;
  secureTextEntry?: boolean;
  disabled?: boolean;
  defaultCode?: string;
  multiline?: boolean;
  numberOfLines?: number;
  type?: 'text' | 'password' | 'phone' | 'search' | 'text-area';
  valueType?: 'number';
  error?: string;
  hideError?: boolean;
  borderError?: boolean;
  custom?: boolean;
  verified?: boolean;
  postFix?: string;
  autoFucus?: boolean;
  mt?: number;
  mainStyles?: StyleProp<ViewStyle>;
  style?: any;
  [key: string]: any;
}

const TextInputField: React.FC<Props> = ({
  label,
  verified,
  error,
  hideError,
  mainStyles,
  mt,
  ...rest
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View style={[{ marginTop: mt ?? spacing.md, width: '100%' }, mainStyles]}>
      {label ? (
        verified ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <Text variant="label" color="textSecondary">
              {label}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                gap: 4,
                alignItems: 'center',
                backgroundColor: colors.successSoft,
                borderRadius: 12,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <MaterialCommunityIcons
                color={colors.success}
                size={12}
                name="check-circle"
              />
              <Text variant="caption" style={{ color: colors.success, fontWeight: '600' }}>
                {t('common.verified', { defaultValue: 'Verified' })}
              </Text>
            </View>
          </View>
        ) : (
          <Text
            variant="label"
            color="textSecondary"
            style={{ marginBottom: 6 }}
          >
            {label}
          </Text>
        )
      ) : null}

      <TextInputFieldRender {...rest} />

      {!hideError && error ? (
        <Text
          variant="caption"
          color="danger"
          style={{ marginTop: 4, marginLeft: 4 }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default TextInputField;