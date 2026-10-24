// src/screens/dashboard/JobSiteDisclosure.tsx
import React, { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { Text, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';

const DISCLOSURE_KEY = 'job_site_monitoring_disclosure_ack';
const MONITORED_STATUSES = [3, 4];

export default function JobSiteDisclosure() {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const accepted = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const config = useSelector((s: RootState) => s.user.monitoringConfig);

  const [visible, setVisible] = useState(false);

  const isActive =
    !!accepted &&
    MONITORED_STATUSES.includes(accepted.status as number) &&
    config?.enabled !== false;

  useEffect(() => {
    let cancelled = false;
    if (!isActive) {
      setVisible(false);
      return;
    }
    AsyncStorage.getItem(DISCLOSURE_KEY)
      .then((v) => {
        if (!cancelled && !v) setVisible(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isActive]);

  const acknowledge = () => {
    setVisible(false);
    AsyncStorage.setItem(DISCLOSURE_KEY, new Date().toISOString()).catch(() => {});
  };

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={acknowledge}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.xl,
        }}
      >
        <View
          style={{
            width: '100%',
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            padding: spacing.lg,
          }}
        >
          <Text variant="h3" style={{ marginBottom: spacing.sm }}>
            {t('cleanerDashboard.monitoring_disclosure_title', {
              defaultValue: 'Location during active jobs',
            })}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ lineHeight: 20, marginBottom: spacing.lg }}
          >
            {t('cleanerDashboard.monitoring_disclosure_body', {
              defaultValue:
                'While you are arrived at or cleaning a job, SwipeKlin records your location so we can confirm the work was carried out on site. This happens only between Arrive and End — never when you are off duty.',
            })}
          </Text>
          <Button
            label={t('cleanerDashboard.monitoring_disclosure_accept', {
              defaultValue: 'I understand',
            })}
            onPress={acknowledge}
            size="lg"
          />
        </View>
      </View>
    </Modal>
  );
}