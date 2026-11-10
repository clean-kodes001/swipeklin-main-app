// Cleaner/components/Inputs/TextInputFieldRender.tsx
import React, { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  Text as RNText,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, AntDesign } from '@expo/vector-icons';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import { handleFormNumberValues } from '../../utils/handleFormNumberValues';

// Lazy-loaded PhoneInput (react-native-phone-number-input pulls in extra deps)
let PhoneInput: any = null;
let phoneInputLoadError: any = null;
const getPhoneInput = () => {
  if (PhoneInput || phoneInputLoadError) return PhoneInput;
  try {
    PhoneInput = require('react-native-phone-number-input').default;
  } catch (error) {
    phoneInputLoadError = error;
  }
  return PhoneInput;
};

const cca2ToFlagEmoji = (countryCode?: string) => {
  const code = (countryCode || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return code.replace(/[A-Z]/g, c =>
    String.fromCodePoint(127397 + c.charCodeAt(0)),
  );
};

interface Props {
  value?: string;
  onChangeText?: (t: string) => void;
  onChange?: (e: any) => void;
  onChangeCountry?: (c: any) => void;
  placeholder?: string;
  keyboardType?: any;
  type?: 'text' | 'password' | 'phone' | 'search' | 'text-area';
  valueType?: 'number';
  disabled?: boolean;
  defaultCode?: string;
  multiline?: boolean;
  numberOfLines?: number;
  autoFucus?: boolean;
  custom?: boolean;
  postFix?: string;
  borderError?: boolean;
}

const TextInputFieldRender: React.FC<Props> = ({
  disabled,
  defaultCode,
  value,
  multiline,
  onChangeText,
  onChangeCountry,
  onChange,
  autoFucus,
  placeholder,
  keyboardType,
  type,
  numberOfLines,
  valueType,
  custom,
  postFix,
  borderError,
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const secureTextEntry = type === 'password';
  const inputRef = useRef<TextInput>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  if (type === 'phone') {
    const normalizedDefaultCode = (defaultCode || 'CA').toUpperCase();
    const PhoneInputComponent = getPhoneInput();

    if (!PhoneInputComponent) {
      return (
        <View
          style={{
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: borderError ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <TextInput
            keyboardType="phone-pad"
            autoCorrect={false}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 15, color: colors.textPrimary, fontFamily: theme.fonts.regular }}
          />
        </View>
      );
    }

    return (
      <PhoneInputComponent
        value={value}
        onChangeText={onChangeText}
        containerStyle={{
          width: '100%',
          height: 52,
          borderWidth: 1,
          borderColor: borderError ? colors.danger : colors.border,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          paddingHorizontal: 0,
          alignItems: 'center',
        }}
        textInputStyle={{
          color: colors.textPrimary,
          fontSize: 15,
          height: 50,
          paddingVertical: 0,
          fontFamily: theme.fonts.regular,
        }}
        textContainerStyle={{
          backgroundColor: 'transparent',
          paddingVertical: 0,
          paddingHorizontal: 0,
          height: 50,
          justifyContent: 'center',
        }}
        codeTextStyle={{ color: colors.textPrimary, fontFamily: theme.fonts.regular, fontSize: 15 }}
        flagButtonStyle={{ marginLeft: 8, height: 50, justifyContent: 'center' }}
        onChangeCountry={onChangeCountry}
        defaultCode={normalizedDefaultCode}
        countryPickerProps={{
          withEmoji: true,
          withFlag: true,
          renderFlagButton: ({ countryCode }: any) => (
            <View
              style={{
                width: 30,
                marginRight: 10,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <RNText style={{ fontSize: 20 }}>
                {cca2ToFlagEmoji(countryCode)}
              </RNText>
            </View>
          ),
        }}
        layout="first"
      />
    );
  }

  const borderColor = borderError
    ? colors.danger
    : focused
    ? colors.primary
    : custom
    ? colors.primary
    : colors.border;

  return (
    <View
      style={{
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor,
        backgroundColor: type === 'search' ? colors.surfaceMuted : colors.surface,
        height: type === 'text-area' ? undefined : 52,
        minHeight: type === 'text-area' ? 120 : undefined,
        paddingHorizontal: spacing.md,
        paddingVertical: type === 'text-area' ? spacing.md : 0,
      }}
    >
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          width: '100%',
        }}
      >
        <TextInput
          ref={inputRef}
          keyboardType={keyboardType || 'default'}
          autoCapitalize="none"
          editable={!disabled}
          multiline={type === 'text-area' ? true : multiline}
          placeholder={placeholder}
          autoCorrect={false}
          numberOfLines={type === 'text-area' ? 5 : numberOfLines}
          placeholderTextColor={colors.textMuted}
          value={value}
          onChange={onChange}
          onChangeText={text => {
            if (!onChangeText) return;
            if (valueType === 'number') {
              handleFormNumberValues(onChangeText, text);
            } else {
              onChangeText(text);
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            color: colors.textPrimary,
            fontSize: 15,
            fontFamily: theme.fonts.regular,
            paddingVertical: 0,
            textAlignVertical: type === 'text-area' ? 'top' : 'center',
          }}
          autoFocus={autoFucus}
          secureTextEntry={secureTextEntry && !showPassword}
        />
        {postFix ? (
          <Text variant="bodySmall" color="textSecondary" style={{ marginLeft: 6 }}>
            {postFix}
          </Text>
        ) : null}
      </Pressable>
      {type === 'search' ? (
        <View style={{ position: 'absolute', right: 14, top: 15 }}>
          <AntDesign name="search1" size={22} color={colors.textMuted} />
        </View>
      ) : type === 'password' ? (
        <TouchableOpacity
          onPress={() => setShowPassword(prev => !prev)}
          style={{ position: 'absolute', right: 14, top: 15 }}
        >
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default TextInputFieldRender;