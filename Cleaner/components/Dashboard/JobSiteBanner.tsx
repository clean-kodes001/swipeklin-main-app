// Cleaner/components/Dashboard/JobSiteBanner.jsx
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { getDistance } from 'geolib';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import { MONITORED_STATUSES } from './ActiveCleanWrapper';

const DEFAULT_RADIUS_M = 100;
const ASSUMED_ACCURACY_M = 100;

const JobSiteBanner = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;

  const acceptedCleanRequest = useSelector(s => s.user.acceptedCleanRequest);
  const livePosition = useSelector(s => s.user.livePosition);
  const permissionState = useSelector(s => s.user.monitoring?.permissionState);
  const config = useSelector(s => s.user.monitoringConfig);

  const status = acceptedCleanRequest?.status;
  if (config?.enabled === false) return null;
  if (!MONITORED_STATUSES.includes(status)) return null;

  if (permissionState === 'denied') {
    return (
      <View style={[styles.banner, { backgroundColor: colors.warningSoft }]}>
        <Ionicons
          name="location-outline"
          size={16}
          color={colors.warning}
          style={styles.icon}
        />
        <Text variant="caption" color="warning">
          {t('cleanerDashboard.location_off_warning')}
        </Text>
      </View>
    );
  }

  const target = acceptedCleanRequest?.clean?.position;
  if (!livePosition?.lat || !target?.lat || !target?.lng) return null;

  const distance = getDistance(
    { latitude: livePosition.lat, longitude: livePosition.lng },
    { latitude: target.lat, longitude: target.lng },
  );
  const radius = config?.radius_m ?? DEFAULT_RADIUS_M;
  const accuracy = livePosition.accuracy ?? ASSUMED_ACCURACY_M;
  if (distance - accuracy <= radius) return null;

  return (
    <View style={[styles.banner, { backgroundColor: colors.dangerSoft }]}>
      <Ionicons
        name="alert-circle"
        size={16}
        color={colors.danger}
        style={styles.icon}
      />
      <Text variant="caption" color="danger">
        {t('cleanerDashboard.left_job_site_warning')}
      </Text>
    </View>
  );
};

export default JobSiteBanner;

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  icon: { marginRight: 8 },
});