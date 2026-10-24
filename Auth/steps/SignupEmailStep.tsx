// src/components/Auth/steps/SignupEmailStep.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Input, Checkbox, Screen } from '../../Customer/src/ui';
import { HeaderWithStep } from './_shared';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'SignupEmail'>;

const SignupEmailStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [email, setEmail] = useState('');
  const [referral, setReferral] = useState('');
  
  // Consent for terms starts checked and is required
  const [consent, setConsent] = useState(true); 
  
  // Marketing is optional, starts unchecked (like the screenshot)
  const [marketing, setMarketing] = useState(false); 

  // User can only continue if they have an email AND have agreed to terms
  const canContinue = email.trim().length > 0 && consent;

  return (
    <Screen padded keyboardAvoiding scroll>
      <HeaderWithStep onBack={() => navigation.goBack()} active={1} />
      
      <Text variant="h1" style={{ marginBottom: 8,fontSize:26 }}>
        {t('auth.signup_email.title')}
      </Text>
      <Text variant="body" color="textSecondary" style={{ marginBottom: 56,fontSize:15 }}>
        We'll send a verification code to confirm your account.
      </Text>

      <Input
        label={t('auth.signup_email.email_label')}
        placeholder={'Enter your email here'}
        leftIcon="mail"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        containerStyle={{ marginBottom: 20 }}
      />
      <Input
        label={t('auth.signup_email.referral_label')}
        placeholder={t('auth.signup_email.referral_placeholder')}
        leftIcon="gift"
        autoCapitalize="characters"
        value={referral}
        onChangeText={setReferral}
        containerStyle={{ marginBottom: 20 }}
      />

      <View style={{ gap: spacing.md }}>
        
        {/* Terms & Privacy (Required) */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <TouchableOpacity 
            onPress={() => setConsent(!consent)} 
            style={{ marginTop: 2, marginRight: spacing.sm }}
          >
            <Checkbox
              checked={consent}
              onChange={setConsent}
              label="" 
            />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text variant="body" style={{ lineHeight: 22, color: theme.colors.textSecondary }}>
              {t('auth.signup_email.consent_prefix')}{' '}
              <Text 
                variant="body" 
                color="primary" 
                onPress={() => Linking.openURL('https://swipeklin.com/pages/terms-of-use')}
              >
                {t('auth.signup_email.terms_link')}
              </Text>
              {' '}{t('common.and')}{' '}
              <Text 
                variant="body" 
                color="primary" 
                onPress={() => Linking.openURL('https://swipeklin.com/pages/privacy-policy')}
              >
                {t('auth.signup_email.privacy_link')}
              </Text>
              .
            </Text>
          </View>
        </View>

        {/* Marketing & Newsletter (Optional) */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <TouchableOpacity 
            onPress={() => setMarketing(!marketing)} 
            style={{ marginTop: 2, marginRight: spacing.sm }}
          >
            <Checkbox
              checked={marketing}
              onChange={setMarketing}
              label=""
            />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text variant="body" style={{ lineHeight: 22, color: theme.colors.textSecondary }}>
              I agree to receive marketing emails and newsletters (optional).
            </Text>
          </View>
        </View>

      </View>

      <Button
        label="Send verification code"
        onPress={() => navigation.navigate('VerifyOtp', { email, marketing } as any)}
        disabled={!canContinue}
        size="lg"
        style={{ marginTop: 24 }}
      />
    </Screen>
  );
};

export default SignupEmailStep;