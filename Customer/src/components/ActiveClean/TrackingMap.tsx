// Customer/src/components/ActiveClean/TrackingMap.tsx
import React, { useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '@ui';

const GOOGLE_MAPS_APIKEY = 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0';

interface Props {
  latitude: number;
  longitude: number;
  cleanerLat?: number;
  cleanerLng?: number;
}

const TrackingMap: React.FC<Props> = ({
  latitude,
  longitude,
  cleanerLat,
  cleanerLng,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const mapRef = useRef<MapView>(null);

  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);

  const hasCleaner =
    Number.isFinite(cleanerLat) && Number.isFinite(cleanerLng);

  return (
    <View
      style={{
        height: 220,
        borderRadius: radius.lg,
        overflow: 'hidden',
        marginBottom: spacing.md,
        backgroundColor: colors.surfaceMuted,
      }}
    >
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={PROVIDER_GOOGLE}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
      >
        <Marker
          coordinate={{ latitude, longitude }}
          title="Cleaning address"
        />
        {hasCleaner && (
          <Marker
            coordinate={{
              latitude: cleanerLat as number,
              longitude: cleanerLng as number,
            }}
            title="Cleaner"
            pinColor={colors.primary}
          />
        )}
        {hasCleaner && (
          <MapViewDirections
            origin={{
              latitude: cleanerLat as number,
              longitude: cleanerLng as number,
            }}
            destination={{ latitude, longitude }}
            apikey={GOOGLE_MAPS_APIKEY}
            strokeWidth={4}
            strokeColor={colors.primary}
            onReady={result => {
              setEtaMinutes(result.duration);
              setDistanceKm(result.distance);
              mapRef.current?.fitToCoordinates(result.coordinates, {
                edgePadding: { top: 24, right: 24, bottom: 24, left: 24 },
                animated: true,
              });
            }}
            onError={errorMessage => {
              console.warn('Directions error:', errorMessage);
            }}
          />
        )}
      </MapView>

      {(etaMinutes != null || distanceKm != null) && (
        <View
          style={{
            position: 'absolute',
            left: 12,
            bottom: 12,
            backgroundColor: colors.surface,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 8,
            flexDirection: 'row',
            gap: 8,
          }}
        >
          {etaMinutes != null && (
            <Text variant="caption" style={{ fontWeight: '700' }}>
              {Math.round(etaMinutes)} min
            </Text>
          )}
          {distanceKm != null && (
            <Text variant="caption" color="textSecondary">
              {distanceKm.toFixed(1)} km
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

export default TrackingMap;