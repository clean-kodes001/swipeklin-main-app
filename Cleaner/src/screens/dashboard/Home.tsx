// src/screens/dashboard/Home.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  useColorScheme,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import * as Location from 'expo-location';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, Avatar, Button, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState, AppDispatch } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';

import { changeStatus, simulateIncomingRequest } from '../../state/actions/dashboard';
import BlockingRequestModal from '../../components/BlockingRequestModal';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const DEFAULT_REGION = {
  latitude: 43.6489,
  longitude: -79.3816,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

// ── Dark map styles (Google Maps SDK) ──────────────────────────────
// Matches the deep-purple/grey aesthetic of the Customer app.
// Works on Android via customMapStyle. On iOS, use `userInterfaceStyle: 'dark'`.
const GOOGLE_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#263c3f' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#6b9a76' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#38414e' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#212a37' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9ca5b3' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#746855' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#1f2835' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#f3d19c' }],
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#2f3948' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#17263c' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#515c6d' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#17263c' }],
  },
];

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  // ── Detect actual rendered theme (system preference may be 'system') ─
  const systemScheme = useColorScheme();
  const effectiveTheme: 'light' | 'dark' =
    preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';

  const user = useSelector((s: RootState) => s.user.user);
  const cleanRequest = useSelector((s: RootState) => s.user.cleanRequest);
  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);

  const mapRef = useRef<MapView>(null);
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [statusPending, setStatusPending] = useState(false);

  const isOnline = user?.online === 1;

  // ── Request location on mount ────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (mounted) setLoadingLocation(false);
          Alert.alert(
            t('home.location_permission_title', {
              defaultValue: 'Location permission required',
            }),
            t('home.location_permission_message', {
              defaultValue: 'SwipeKlin needs your location to match you with nearby jobs.',
            }),
          );
          return;
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (mounted) {
          setLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          setLoadingLocation(false);
        }
      } catch (err) {
        if (mounted) setLoadingLocation(false);
        // eslint-disable-next-line no-console
        console.log('Location error:', err);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [t]);

  // ── Center map on location ───────────────────────────────────────
  useEffect(() => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          ...location,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        400,
      );
    }
  }, [location]);

  // ── Toggle online/offline ────────────────────────────────────────
  const toggleOnline = useCallback(async () => {
    if (statusPending) return;
    setStatusPending(true);

    try {
      if (!location) {
        Alert.alert(
          t('common.error', { defaultValue: 'Error' }),
          t('home.location_error_unavailable', {
            defaultValue: 'Unable to get your location. Check your GPS settings and try again.',
          }),
        );
        return;
      }

      await dispatch(
        changeStatus({
          online: isOnline ? 0 : 1,
          current_position: location,
          current_location: t('home.my_location', { defaultValue: 'My location' }),
        }),
      ).unwrap();
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('home.location_error_generic', { defaultValue: 'Error getting your location.' }),
      );
    } finally {
      setStatusPending(false);
    }
  }, [dispatch, isOnline, location, statusPending, t]);

  // ── Demo: simulate an incoming request ───────────────────────────
  const triggerDemoRequest = useCallback(() => {
    if (!isOnline) {
      Alert.alert(
        t('common.error', { defaultValue: 'You need to be online' }),
        t('home.youre_offline', {
          defaultValue: "You're offline — go online first.",
        }),
      );
      return;
    }
    dispatch(simulateIncomingRequest());
  }, [dispatch, isOnline, t]);

  return (
    <Screen padded={false} edges={['top']}>
      {/* ── Full-screen map ──────────────────────────────── */}
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={
          location
            ? { ...location, latitudeDelta: 0.01, longitudeDelta: 0.01 }
            : DEFAULT_REGION
        }
        showsUserLocation
        showsMyLocationButton={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        // ── Theme-aware rendering ─────────────────────────
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        customMapStyle={isDark ? GOOGLE_DARK_STYLE : []}
      >
        {location && (
          <Marker coordinate={location}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: isOnline ? colors.success : colors.textMuted,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: '#FFFFFF',
              }}
            >
              <Feather name="navigation" size={14} color="#FFFFFF" />
            </View>
          </Marker>
        )}
      </MapView>

      {/* ── Floating profile pill (top-left) ─────────────── */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top + spacing.sm,
          left: spacing.md,
          right: spacing.md,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Tabs')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            paddingVertical: 6,
            paddingLeft: 6,
            paddingRight: spacing.md,
            borderRadius: 24,
            gap: spacing.sm,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 6,
          }}
        >
          <Avatar
            name={`${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() || 'Cleaner'}
            uri={user?.avatar ?? undefined}
            size={32}
          />
          <View>
            <Text variant="caption" color="textMuted" style={{ fontSize: 10, lineHeight: 13 }}>
              {t('home.greeting', {
                defaultValue: 'Hello, {{name}}',
                name: user?.first_name ?? 'there',
              })}
            </Text>
            <Text
              variant="bodySmall"
              numberOfLines={1}
              style={{ fontSize: 13, fontWeight: '600', marginTop: 1, maxWidth: 140 }}
            >
              {user?.first_name} {user?.last_name}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Status pill (top-right) */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.sm,
            paddingVertical: 6,
            borderRadius: 20,
            gap: 6,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 6,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: isOnline ? colors.success : colors.textMuted,
            }}
          />
          <Text variant="caption" style={{ fontSize: 11, fontWeight: '600' }}>
            {isOnline
              ? t('home.online', { defaultValue: 'Online' })
              : t('home.offline', { defaultValue: 'Offline' })}
          </Text>
        </View>
      </View>

      {/* ── Bottom sheet card ─────────────────────────────── */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        }}
      >
        <Card
          style={{
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            padding: spacing.lg,
            gap: spacing.md,
          }}
        >
          {/* Header row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {loadingLocation ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: isOnline ? colors.success : colors.textMuted,
                }}
              />
            )}
            <Text variant="title" style={{ fontSize: 18, flex: 1 }}>
              {loadingLocation
                ? t('home.getting_location', { defaultValue: 'Getting your location…' })
                : isOnline
                ? t('home.youre_online', { defaultValue: "You're online" })
                : t('home.youre_offline', { defaultValue: "You're offline" })}
            </Text>
          </View>

          {/* Subtitle / current location */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}>
            <Feather
              name="map-pin"
              size={14}
              color={colors.textMuted}
              style={{ marginTop: 2 }}
            />
            <Text
              variant="bodySmall"
              color="textSecondary"
              numberOfLines={2}
              style={{ flex: 1, lineHeight: 20 }}
            >
              {isOnline
                ? t('home.wont_receive_requests', {
                    defaultValue: "You won't miss any requests — we'll ping you when one comes.",
                  })
                : t('home.click_button_to_start', {
                    defaultValue:
                      'Tap the button below to start receiving cleaning requests.',
                  })}
            </Text>
          </View>

          {/* Big online/offline button */}
          <Button
            label={
              statusPending
                ? t('common.please_wait', { defaultValue: 'Please wait…' })
                : isOnline
                ? t('home.go_offline', { defaultValue: 'Go offline' })
                : t('home.go_online', { defaultValue: 'Go online' })
            }
            variant={isOnline ? 'outline' : 'primary'}
            onPress={toggleOnline}
            loading={statusPending}
            disabled={loadingLocation || statusPending}
            size="lg"
          />

          {/* Demo trigger — remove when socket is wired */}
          {__DEV__ && isOnline && (
            <TouchableOpacity
              onPress={triggerDemoRequest}
              activeOpacity={0.75}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: spacing.sm,
              }}
            >
              <Ionicons name="flask" size={14} color={colors.primary} />
              <Text variant="caption" color="primary" style={{ fontSize: 11, fontWeight: '600' }}>
                {t('home.demoTrigger', { defaultValue: 'Simulate incoming request (demo)' })}
              </Text>
            </TouchableOpacity>
          )}
        </Card>
      </View>

      {/* ── Incoming request modal ────────────────────────── */}
      <BlockingRequestModal
        onAccepted={(id) => {
          navigation.navigate('ActiveClean');
        }}
      />
    </Screen>
  );
}