// src/screens/dashboard/JobSiteBanner.tsx
import React from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';
import { getDistance } from 'geolib';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';

const DEFAULT_RADIUS_M = 100;
const ASSUMED_ACCURACY_M = 100;
const MONITORED_STATUSES = [3, 4];

export default function JobSiteBanner() {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const accepted = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const livePosition = useSelector((s: RootState) => s.user.livePosition);
  const permissionState = useSelector((s: RootState) => s.user.monitoring?.permissionState);
  const config = useSelector((s: RootState) => s.user.monitoringConfig);

  if (config?.enabled === false) return null;
  if (!accepted || !MONITORED_STATUSES.includes(accepted.status as number)) return null;

  if (permissionState === 'denied') {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: '#FCF8E3',
        }}
      >
        <Ionicons name="location-outline" size={16} color="#8a6d3b" />
        <Text variant="caption" style={{ color: '#8a6d3b', flex: 1, fontSize: 12 }}>
          {t('cleanerDashboard.location_off_warning', {
            defaultValue: 'Location is off. Turn it back on to keep this job verified.',
          })}
        </Text>
      </View>
    );
  }

  const target = accepted.clean?.position;
  if (!livePosition?.lat || !target?.lat) return null;

  const distance = getDistance(
    { latitude: livePosition.lat, longitude: livePosition.lng },
    { latitude: target.lat, longitude: target.lng },
  );

  const radiusM = config?.radius_m ?? DEFAULT_RADIUS_M;
  const accuracy = livePosition.accuracy ?? ASSUMED_ACCURACY_M;
  if (distance - accuracy <= radiusM) return null;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: '#FFEBEE',
      }}
    >
      <Ionicons name="alert-circle" size={16} color="#a94442" />
      <Text variant="caption" style={{ color: '#a94442', flex: 1, fontSize: 12 }}>
        {t('cleanerDashboard.left_job_site_warning', {
          defaultValue: 'You appear to have left the job site. Return to the property to continue this clean.',
        })}
      </Text>
    </View>
  );
}