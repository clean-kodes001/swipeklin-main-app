// src/components/ActiveClean/TrackingMap.tsx
//
// Placeholder for the map. When ready, replace the View below with
// react-native-maps `<MapView>` + `<Marker>` + `<MapViewDirections>`.
// Kept as a styled placeholder so the screen renders cleanly without
// Google Cloud credentials wired up yet.

import React from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';

interface Props {
  latitude: number;
  longitude: number;
  etaMinutes?: number;
  distanceKm?: number;
}

const TrackingMap: React.FC<Props> = ({ etaMinutes, distanceKm }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  return (
    <View
      style={{
        height: 220,
        borderRadius: radius.lg,
        backgroundColor: colors.surfaceMuted,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
        overflow: 'hidden',
      }}
    >
      <Feather name="map" size={32} color={colors.textMuted} />
      <Text variant="bodySmall" color="textMuted" style={{ marginTop: spacing.sm }}>
        {t('activeClean.calculating_route')}
      </Text>
      {(etaMinutes || distanceKm) && (
        <View style={{ flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md }}>
          {etaMinutes !== undefined && (
            <View style={{ alignItems: 'center' }}>
              <Text variant="h3" color="primary">{etaMinutes} min</Text>
              <Text variant="caption" color="textMuted">{t('activeClean.eta_label')}</Text>
            </View>
          )}
          {distanceKm !== undefined && (
            <View style={{ alignItems: 'center' }}>
              <Text variant="h3" color="primary">{distanceKm.toFixed(1)} km</Text>
              <Text variant="caption" color="textMuted">{t('activeClean.distance_label')}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

export default TrackingMap;