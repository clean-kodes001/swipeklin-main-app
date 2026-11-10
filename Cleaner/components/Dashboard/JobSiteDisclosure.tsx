// Cleaner/components/Dashboard/JobSiteDisclosure.jsx
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Text, Button } from '../../ui';
import { useTheme } from '@theme';
import { MONITORED_STATUSES } from './ActiveCleanWrapper';

export const DISCLOSURE_KEY = 'job_site_monitoring_disclosure_ack';

const JobSiteDisclosure = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const [visible, setVisible] = useState(false);

  const acceptedCleanRequest = useSelector(s => s.user.acceptedCleanRequest);
  const config = useSelector(s => s.user.monitoringConfig);

  const status = acceptedCleanRequest?.status;
  const active = MONITORED_STATUSES.includes(status) && config?.enabled !== false;

  useEffect(() => {
    let cancelled = false;
    if (!active) {
      setVisible(false);
      return;
    }
    AsyncStorage.getItem(DISCLOSURE_KEY)
      .then(value => {
        if (!cancelled && !value) setVisible(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  const acknowledge = () => {
    setVisible(false);
    AsyncStorage.setItem(DISCLOSURE_KEY, new Date().toISOString()).catch(() => {});
  };

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={acknowledge}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text variant="h3" style={{ marginBottom: 12 }}>
            {t('cleanerDashboard.monitoring_disclosure_title')}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ lineHeight: 20, marginBottom: 20 }}
          >
            {t('cleanerDashboard.monitoring_disclosure_body')}
          </Text>
          <Button
            label={t('cleanerDashboard.monitoring_disclosure_accept')}
            onPress={acknowledge}
            size="md"
            fullWidth
            style={{ backgroundColor: colors.success }}
          />
        </View>
      </View>
    </Modal>
  );
};

export default JobSiteDisclosure;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    borderRadius: 12,
    padding: 20,
  },
});