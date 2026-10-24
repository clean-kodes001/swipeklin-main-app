// src/components/Home/AddressModal.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  useColorScheme,
  StyleSheet,
} from 'react-native';
import MapView, { PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Input, AppBar, Screen } from '../../ui';

export interface PickedAddress {
  label: string;
  lat: number;
  lng: number;
}

interface Props {
  visible: boolean;
  initial?: PickedAddress | null;
  onClose: () => void;
  onConfirm: (address: PickedAddress) => void;
}

const DEFAULT_REGION = {
  latitude: 43.6489,
  longitude: -79.3816,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

const RECENT_ADDRESSES = [
  {
    id: '1',
    label: 'Home',
    sublabel: '12 King St W, Toronto',
    lat: 43.6489,
    lng: -79.3816,
    icon: 'home' as const,
  },
  {
    id: '2',
    label: 'Office',
    sublabel: '100 Queen St W, Toronto',
    lat: 43.6532,
    lng: -79.3832,
    icon: 'briefcase' as const,
  },
  {
    id: '3',
    label: 'Parents',
    sublabel: '250 Yonge St, Toronto',
    lat: 43.6544,
    lng: -79.3802,
    icon: 'map-pin' as const,
  },
];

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
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#746855' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2835' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3d19c' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3948' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#515c6d' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#17263c' }] },
];

// ── Shared shadow presets ─────────────────────────────────
// Very soft, near-white ambient shadow — the "floating softly" look
const createSoftShadow = (isDark: boolean) => ({
  shadowColor: isDark ? '#000000' : '#FFFFFF',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: isDark ? 0.4 : 0.9,
  shadowRadius: 10,
  elevation: isDark ? 4 : 2,
});

const createFloatingShadow = (isDark: boolean) => ({
  shadowColor: isDark ? '#000000' : '#FFFFFF',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: isDark ? 0.5 : 0.95,
  shadowRadius: 24,
  elevation: isDark ? 8 : 4,
});

// ═════════════════════════════════════════════════════════
// Map picker (unchanged flow, softened shadows)
// ═════════════════════════════════════════════════════════
interface MapPickerProps {
  visible: boolean;
  initial?: PickedAddress | null;
  onClose: () => void;
  onConfirm: (address: PickedAddress) => void;
  isDark: boolean;
  mapUI: 'light' | 'dark';
}

const MapPicker: React.FC<MapPickerProps> = ({
  visible,
  initial,
  onClose,
  onConfirm,
  isDark,
  mapUI,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const mapRef = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(
    initial
      ? {
          latitude: initial.lat,
          longitude: initial.lng,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        }
      : DEFAULT_REGION,
  );
  const [addressLabel, setAddressLabel] = useState(
    initial?.label ?? 'Move the map to pick a location',
  );
  const [geocoding, setGeocoding] = useState(false);
  const [locating, setLocating] = useState(false);
  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reverseGeocode = useCallback(
    async (latitude: number, longitude: number) => {
      setGeocoding(true);
      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        const first = places?.[0];
        if (first) {
          const l = [first.streetNumber, first.street, first.city]
            .filter(Boolean)
            .join(' ');
          setAddressLabel(l || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } else {
          setAddressLabel(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }
      } catch {
        setAddressLabel(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      } finally {
        setGeocoding(false);
      }
    },
    [],
  );

  const handleRegionChangeComplete = useCallback(
    (r: Region) => {
      setRegion(r);
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      geocodeTimer.current = setTimeout(() => {
        reverseGeocode(r.latitude, r.longitude);
      }, 350);
    },
    [reverseGeocode],
  );

  const goToCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Enable location access in Settings.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      mapRef.current?.animateToRegion(next, 500);
    } catch {
      // ignore
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    if (!initial) {
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        .then((pos) => {
          mapRef.current?.animateToRegion(
            {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              latitudeDelta: 0.008,
              longitudeDelta: 0.008,
            },
            500,
          );
        })
        .catch(() => {});
    }
  }, [visible, initial]);

  const confirm = () => {
    onConfirm({
      label: addressLabel,
      lat: region.latitude,
      lng: region.longitude,
    });
  };

  const softShadow = createSoftShadow(isDark);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={region}
          onRegionChangeComplete={handleRegionChangeComplete}
          showsUserLocation
          showsMyLocationButton={false}
          toolbarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          userInterfaceStyle={Platform.OS === 'ios' ? mapUI : undefined}
          customMapStyle={
            Platform.OS === 'android' && isDark ? GOOGLE_DARK_STYLE : undefined
          }
        />

        {/* Static center pin */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            marginLeft: -22,
            marginTop: -52,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: 'rgba(255,255,255,0.5)',
              ...createFloatingShadow(isDark),
            }}
          >
            <Feather name="map-pin" size={20} color="#FFFFFF" />
          </View>
          <View
            style={{
              width: 4,
              height: 14,
              backgroundColor: colors.primary,
              marginTop: -2,
              borderRadius: 2,
            }}
          />
          <View
            style={{
              width: 10,
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(0,0,0,0.2)',
              marginTop: 1,
            }}
          />
        </View>

        {/* Back button */}
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.85}
          style={{
            position: 'absolute',
            top: insets.top + spacing.sm,
            left: spacing.lg,
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
            ...softShadow,
          }}
        >
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        {/* Title chip */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: insets.top + spacing.sm,
            left: 44 + spacing.lg + spacing.sm,
            right: 44 + spacing.lg + spacing.sm,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
            ...softShadow,
          }}
        >
          <Text variant="bodySmall" style={{ fontWeight: '600' }}>
            Pick your address
          </Text>
        </View>

        {/* Recenter FAB */}
        <TouchableOpacity
          onPress={goToCurrentLocation}
          activeOpacity={0.85}
          disabled={locating}
          style={{
            position: 'absolute',
            right: spacing.lg,
            bottom: 220,
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
            ...softShadow,
            opacity: locating ? 0.7 : 1,
          }}
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Feather name="crosshair" size={20} color={colors.primary} />
          )}
        </TouchableOpacity>

        {/* Bottom card */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
            ...createFloatingShadow(isDark),
            gap: spacing.md,
          }}
        >
          <View>
            <Text
              variant="caption"
              color="textMuted"
              style={{
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                fontSize: 11,
              }}
            >
              Selected location
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 4,
                gap: spacing.sm,
              }}
            >
              <Feather name="map-pin" size={16} color={colors.primary} />
              <Text
                variant="body"
                numberOfLines={2}
                style={{ flex: 1, fontWeight: '600' }}
              >
                {geocoding ? 'Finding address…' : addressLabel}
              </Text>
              {geocoding && (
                <ActivityIndicator size="small" color={colors.primary} />
              )}
            </View>
          </View>

          <Button label="Confirm location" onPress={confirm} size="lg" disabled={geocoding} />
        </View>
      </View>
    </Modal>
  );
};

// ═════════════════════════════════════════════════════════
// Main AddressModal
// ═════════════════════════════════════════════════════════
export const AddressModal: React.FC<Props> = ({
  visible,
  initial,
  onClose,
  onConfirm,
}) => {
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [label, setLabel] = useState(initial?.label ?? '');
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(
    initial ? { latitude: initial.lat, longitude: initial.lng } : null,
  );
  const [locating, setLocating] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  const systemScheme = useColorScheme();
  const effectiveTheme =
    preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';
  const mapUI = isDark ? 'dark' : 'light';

  const softShadow = createSoftShadow(isDark);

  useEffect(() => {
    if (visible) {
      setLabel(initial?.label ?? '');
      setPin(
        initial ? { latitude: initial.lat, longitude: initial.lng } : null,
      );
    }
  }, [visible, initial]);

  const useCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('errors.generic'), 'Location permission denied.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;
      setPin({ latitude, longitude });

      try {
        const places = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        const first = places?.[0];
        if (first) {
          const l = [first.streetNumber, first.street, first.city]
            .filter(Boolean)
            .join(' ');
          setLabel(l || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } else {
          setLabel(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }
      } catch {
        setLabel(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      }
    } catch {
      Alert.alert(t('errors.generic'), 'Could not fetch your location.');
    } finally {
      setLocating(false);
    }
  };

  const pickRecent = (item: (typeof RECENT_ADDRESSES)[number]) => {
    setPin({ latitude: item.lat, longitude: item.lng });
    setLabel(item.sublabel);
  };

  const canConfirm = !!pin && !!label.trim();
  const confirm = () => {
    if (!pin) return;
    onConfirm({ label, lat: pin.latitude, lng: pin.longitude });
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <Screen padded={false}>
          <View style={{ paddingHorizontal: spacing.md }}>
            <AppBar title={t('home.address_label')} onBack={onClose} />
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={{
                padding: spacing.md,
                paddingBottom: spacing.huge,
                gap: spacing.md,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Hero copy */}
              <View style={{ marginBottom: spacing.xs }}>
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    letterSpacing: 0.6,
                    fontWeight: '600',
                    marginBottom: 4,
                  }}
                >
                  Cleaning address
                </Text>
                <Text variant="h3" style={{ fontSize: 20, lineHeight: 26 }}>
                  Where should we clean?
                </Text>
              </View>

              {/* Address input */}
              <Input
                label={t('home.address_label')}
                placeholder={t('home.address_placeholder')}
                value={label}
                onChangeText={setLabel}
                leftIcon="search"
              />

              {/* Two action cards — very light borders + near-white shadow */}
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <TouchableOpacity
                  onPress={useCurrentLocation}
                  activeOpacity={0.8}
                  disabled={locating}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.sm,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    gap: spacing.xs,
                    opacity: locating ? 0.6 : 1,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(0,0,0,0.03)',
                    ...softShadow,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: `${colors.primary}15`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {locating ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Feather name="crosshair" size={18} color={colors.primary} />
                    )}
                  </View>
                  <Text
                    variant="bodySmall"
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      marginTop: 2,
                    }}
                  >
                    {locating ? 'Locating…' : 'Use current\nlocation'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setMapPickerOpen(true)}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.sm,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    gap: spacing.xs,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(0,0,0,0.03)',
                    ...softShadow,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: `${colors.primary}15`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather name="map" size={18} color={colors.primary} />
                  </View>
                  <Text
                    variant="bodySmall"
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      marginTop: 2,
                    }}
                  >
                    Find address{'\n'}on map
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Pinned coordinate hint */}
              {pin && !locating && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 4,
                  }}
                >
                  <Feather
                    name="check-circle"
                    size={12}
                    color={colors.primary}
                  />
                  <Text
                    variant="caption"
                    color="textMuted"
                    numberOfLines={1}
                    style={{ flex: 1, fontSize: 11 }}
                  >
                    Pinned at {pin.latitude.toFixed(5)},{' '}
                    {pin.longitude.toFixed(5)}
                  </Text>
                </View>
              )}

              {/* Recent addresses */}
              <View style={{ marginTop: spacing.xs }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: spacing.sm,
                  }}
                >
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                      fontWeight: '600',
                    }}
                  >
                    {t('home.recent_addresses')}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ fontSize: 10 }}
                  >
                    Tap to select
                  </Text>
                </View>

                <View style={{ gap: spacing.sm }}>
                  {RECENT_ADDRESSES.map((r) => {
                    const isActive =
                      !!pin && pin.latitude === r.lat && pin.longitude === r.lng;
                    return (
                      <TouchableOpacity
                        key={r.id}
                        onPress={() => pickRecent(r)}
                        activeOpacity={0.75}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: spacing.md,
                          paddingVertical: spacing.sm + 2,
                          paddingHorizontal: spacing.md,
                          borderRadius: 14,
                          backgroundColor: colors.surface,
                          borderWidth: StyleSheet.hairlineWidth,
                          borderColor: isActive
                            ? `${colors.primary}40`
                            : isDark
                              ? 'rgba(255,255,255,0.05)'
                              : 'rgba(0,0,0,0.03)',
                          ...softShadow,
                        }}
                      >
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            backgroundColor: isActive
                              ? colors.primary
                              : `${colors.primary}14`,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Feather
                            name={r.icon}
                            size={14}
                            color={isActive ? '#FFFFFF' : colors.primary}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            variant="bodySmall"
                            numberOfLines={1}
                            style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: isActive
                                ? colors.primary
                                : colors.textPrimary,
                            }}
                          >
                            {r.label}
                          </Text>
                          <Text
                            variant="caption"
                            color="textMuted"
                            numberOfLines={1}
                            style={{ marginTop: 1, fontSize: 11 }}
                          >
                            {r.sublabel}
                          </Text>
                        </View>
                        {isActive ? (
                          <Feather
                            name="check-circle"
                            size={16}
                            color={colors.primary}
                          />
                        ) : (
                          <Feather
                            name="chevron-right"
                            size={16}
                            color={colors.textMuted}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            {/* Sticky confirm — soft near-white shadow above, no visible border */}
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingTop: spacing.sm,
                paddingBottom: Math.max(spacing.md, 12),
                backgroundColor: colors.surface,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: isDark
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(0,0,0,0.04)',
                ...createFloatingShadow(isDark),
              }}
            >
              <Button
                label={t('home.confirm_address')}
                onPress={confirm}
                disabled={!canConfirm}
                size="md"
              />
            </View>
          </KeyboardAvoidingView>
        </Screen>
      </Modal>

      <MapPicker
        visible={mapPickerOpen}
        initial={pin ? { label, lat: pin.latitude, lng: pin.longitude } : null}
        onClose={() => setMapPickerOpen(false)}
        onConfirm={(addr) => {
          setPin({ latitude: addr.lat, longitude: addr.lng });
          setLabel(addr.label);
          setMapPickerOpen(false);
        }}
        isDark={isDark}
        mapUI={mapUI}
      />
    </>
  );
};

export default AddressModal;