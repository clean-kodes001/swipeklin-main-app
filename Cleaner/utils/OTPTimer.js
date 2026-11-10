// Cleaner/utils/OTPTimer.js
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '../ui';
import { useTheme } from '@theme';

const OTPTimer = ({ minutes: initialMinutes = 2, seconds: initialSeconds = 0, onExpire }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [minutes, setMinutes] = useState(initialMinutes);
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    const id = setInterval(() => {
      setSeconds(prev => {
        if (prev > 0) return prev - 1;
        setMinutes(m => {
          if (m > 0) {
            setSeconds(59);
            return m - 1;
          }
          clearInterval(id);
          if (onExpire) onExpire();
          return 0;
        });
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [onExpire]);

  if (minutes === 0 && seconds === 0) return null;

  return (
    <View style={{ alignItems: 'center', marginVertical: 8 }}>
      <Text variant="bodySmall" color="textMuted">
        {t('otp.expires_in', { defaultValue: 'Expires in' })}{' '}
        <Text variant="bodySmall" weight="semibold" color="primary">
          {minutes}:{String(seconds).padStart(2, '0')}
        </Text>
      </Text>
    </View>
  );
};

export default OTPTimer;