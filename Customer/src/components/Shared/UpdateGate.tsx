// Customer/src/components/Shared/UpdateGate.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  View,
  Alert,
} from 'react-native';
import * as Device from 'expo-device';

import { Text, Button } from '@ui';
import { useTheme } from '@theme';
import { Client } from '../../lib/api/client';
import { VERSION_CHECK } from '../../lib/api/endpoints';
import { useAppTranslation } from '../../i18n';

const compareVersions = (a: string, b: string): number => {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

const UpdateGate: React.FC = () => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [forced, setForced] = useState(false);
  const [storeUrl, setStoreUrl] = useState<string | null>(null);
  const promptedRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await Client<any>({
          method: 'GET',
          path: `${VERSION_CHECK}?platform=${Platform.OS}`,
          processError: false,
        });
        const data = res.data;
        const current = Device.osVersion ?? '0.0.0';
        const appVersion =
          (Device as any).nativeApplicationVersion ?? '0.0.0';
        const ver = appVersion || current;
        const url = data?.store_url || null;
        setStoreUrl(url);

        if (
          data?.min_version &&
          compareVersions(ver, data.min_version) < 0
        ) {
          setForced(true);
          return;
        }
        if (
          !promptedRef.current &&
          data?.latest_version &&
          compareVersions(ver, data.latest_version) < 0
        ) {
          promptedRef.current = true;
          Alert.alert(
            t('update.available_title', { defaultValue: 'Update available' }),
            t('update.available_message', {
              defaultValue:
                'A new version of SwipeKlin is available. Update now for the best experience.',
            }),
            [
              { text: t('common.later', { defaultValue: 'Later' }), style: 'cancel' },
              {
                text: t('common.update_now', { defaultValue: 'Update now' }),
                onPress: () => url && Linking.openURL(url),
              },
            ],
          );
        }
      } catch {
        // never block the app when the check fails
      }
    })();
  }, [t]);

  if (!forced) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Image
          style={styles.icon}
          source={require('../../../../assets/images/icons8-easy-100.png')}
        />
        <Text variant="h2" align="center" style={{ marginBottom: spacing.md }}>
          {t('update.required_title', { defaultValue: 'Please update' })}
        </Text>
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ width: '90%', marginBottom: spacing.lg }}
        >
          {t('update.required_message', {
            defaultValue:
              'This version of SwipeKlin is no longer supported. Please update to continue.',
          })}
        </Text>
        <Button
          label={t('common.update_now', { defaultValue: 'Update now' })}
          size="lg"
          onPress={() => storeUrl && Linking.openURL(storeUrl)}
        />
      </View>
    </Modal>
  );
};

export default UpdateGate;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  icon: {
    width: 96,
    height: 96,
    marginBottom: 24,
  },
});