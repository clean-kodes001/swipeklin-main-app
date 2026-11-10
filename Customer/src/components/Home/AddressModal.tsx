// Customer/src/components/Home/AddressModal.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ActivityIndicator,
  TextInput,
  useColorScheme,
  StyleSheet,
} from 'react-native';
import MapView, { PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, AppBar, Screen } from '@ui';
import { AddressInput } from '../Shared/AddressInput';
import {
  reverseGeocodePlace,
  forwardGeocodeAddress,
  PlaceDetails,
} from '../../lib/places/GooglePlaces';
import { storage, KEYS } from '../../lib/storage';
import type { RootState } from '../../state/slices/rootReducer';

export interface PickedAddress {
  label: string;
  lat: number;
  lng: number;
  state_id?: number | null;
  city_id?: number | null;
  postal_code?: string | null;
}

export interface RecentAddressSnapshot {
  cleanTypeId?: number;
  cleanTypeName?: string;
  rooms?: {
    bedrooms?: number;
    washrooms?: number;
    kitchens?: number;
    otherRooms?: number;
    livingRooms?: number;
    diningRooms?: number;
    laundryRooms?: number;
    officeRooms?: number;
  };
  extras?: {
    refrigerators?: number;
    stoves?: number;
    dishWasher?: number;
    microwave?: number;
  };
  frequencyKind?: 'one_time' | 'recurring' | 'custom';
  frequencyInterval?: string;
  notes?: string;
}

interface Props {
  visible: boolean;
  initial?: PickedAddress | null;
  onClose: () => void;
  onConfirm: (address: PickedAddress) => void;
  currentSnapshot?: RecentAddressSnapshot;
  onRestoreSnapshot?: (snapshot: RecentAddressSnapshot) => void;
}

interface RecentAddress {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  icon: 'home' | 'briefcase' | 'map-pin';
  state_id?: number | null;
  postal_code?: string | null;
  snapshot?: RecentAddressSnapshot;
}

const DEFAULT_REGION = {
  latitude: 43.6489,
  longitude: -79.3816,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

const GOOGLE_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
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

const isCoordinateLabel = (s?: string | null): boolean =>
  !!s && /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(s.trim());

/* ────────────────────────────────────────────────
 *  STREET-NUMBER DETECTION
 *
 *  A complete service address must start with a house number.
 *  We accept the common Canadian / North American formats:
 *
 *    123 Main St              → ✓
 *    123-456 Main St          → ✓ (unit-house with hyphen)
 *    123 1/2 Main St          → ✓ (mixed fraction lot number)
 *    123A Main St             → ✓ (letter suffix)
 *    12-345 Main St           → ✓
 *    Apt 4, 123 Main St       → ✓ (leading unit label)
 *    Unit 5 123 Main St       → ✓
 *    123 Main St NW           → ✓
 *
 *  Rejected:
 *    Main St                  → ✗ (no number at all)
 *    Saskatchewan Street West → ✗
 *    Box 12 Main St           → ✗ (rural box, not a house number)
 *
 *  The regex requires a digit within the first "word-ish" token after
 *  any leading unit keyword. This is deliberately strict — cheaper to
 *  reject "Main St" than to fail a booking dispatch later.
 * ──────────────────────────────────────────────── */

const LEADING_UNIT = /^(?:apt|apartment|unit|suite|ste|#)\s*[\w-]+,?\s+/i;
const HOUSE_NUMBER = /^\d+[A-Za-z]?(?:\s*[-–]\s*\d+)?(?:\s+\d+\/\d+)?\b/;

const hasStreetNumber = (raw?: string | null): boolean => {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;

  // Strip a leading "Apt 4, " / "Unit 5 " so the house number is the
  // first token we actually test.
  const withoutUnit = trimmed.replace(LEADING_UNIT, '');

  return HOUSE_NUMBER.test(withoutUnit);
};

const robustResolveCoords = async (
  lat: number,
  lng: number,
): Promise<PlaceDetails | null> => {
  try {
    const rev = await reverseGeocodePlace(lat, lng);
    if (rev?.formatted_address && !isCoordinateLabel(rev.formatted_address)) {
      return rev;
    }
  } catch (err) {
    if (__DEV__) console.warn('[robustResolveCoords] reverse failed', err);
  }
  try {
    const fwd = await forwardGeocodeAddress(`${lat},${lng}`);
    if (fwd?.formatted_address && !isCoordinateLabel(fwd.formatted_address)) {
      return fwd;
    }
  } catch (err) {
    if (__DEV__) console.warn('[robustResolveCoords] forward failed', err);
  }
  return null;
};

const resolveStateId = (
  states: any[] | undefined,
  province?: string | null,
  provinceShort?: string | null,
): number | null => {
  if (!Array.isArray(states) || states.length === 0) return null;
  const norm = (s: any) => String(s ?? '').trim().toLowerCase();
  const p = norm(province);
  const ps = norm(provinceShort);

  const match =
    (p && states.find((s: any) => norm(s.name) === p)) ||
    (ps && states.find((s: any) => norm(s.sortname) === ps)) ||
    (ps && states.find((s: any) => norm(s.code) === ps)) ||
    null;

  return match?.id != null ? Number(match.id) : null;
};

const recentKeyFor = (userId?: string | number | null) =>
  `${KEYS.RECENT_ADDRESSES}:${userId ?? 'guest'}`;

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
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();
  const states = useSelector(
    (s: RootState) =>
      s.data.authenticated?.states ?? s.data.unAuthenticated?.states ?? [],
  );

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
  const [addressLabel, setAddressLabel] = useState<string | null>(
    initial?.label ?? null,
  );
  const [details, setDetails] = useState<PlaceDetails | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeFailed, setGeocodeFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reverse = useCallback(async (latitude: number, longitude: number) => {
    setGeocoding(true);
    setGeocodeFailed(false);
    try {
      const det = await robustResolveCoords(latitude, longitude);
      if (!det?.formatted_address) {
        setDetails(null);
        setAddressLabel(null);
        setGeocodeFailed(true);
        return;
      }
      setDetails(det);
      setAddressLabel(det.formatted_address);
    } catch {
      setDetails(null);
      setAddressLabel(null);
      setGeocodeFailed(true);
    } finally {
      setGeocoding(false);
    }
  }, []);

  const handleRegionChangeComplete = useCallback(
    (r: Region) => {
      setRegion(r);
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      geocodeTimer.current = setTimeout(() => {
        reverse(r.latitude, r.longitude);
      }, 350);
    },
    [reverse],
  );

  const goToCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          t('address_modal.permission_needed_title', {
            defaultValue: 'Permission needed',
          }),
          t('address_modal.permission_needed_body', {
            defaultValue: 'Enable location access in Settings.',
          }),
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      mapRef.current?.animateToRegion(
        {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        500,
      );
    } catch {
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    if (!initial) {
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        .then(pos => {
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
    if (!details?.formatted_address) {
      Alert.alert(
        t('address_modal.unresolved_title', {
          defaultValue: 'Address unresolved',
        }),
        t('address_modal.unresolved_body', {
          defaultValue:
            'We could not resolve this pin to a real address. Please move the map slightly or type the address instead.',
        }),
      );
      return;
    }

    // NEW: reject street-only addresses from the map pin too.
    if (!hasStreetNumber(details.formatted_address)) {
      Alert.alert(
        t('address_modal.street_number_required_title', {
          defaultValue: 'Street number required',
        }),
        t('address_modal.street_number_required_body', {
          defaultValue:
            'The pin resolved to a street without a house number. Please zoom in further, drag the pin onto the exact building, or type the full address including the number.',
        }),
      );
      return;
    }

    const state_id = resolveStateId(
      states,
      details?.province,
      details?.province_short,
    );
    if (!state_id) {
      Alert.alert(
        t('address_modal.not_supported_title', {
          defaultValue: 'Location not supported',
        }),
        t('address_modal.not_supported_body', {
          defaultValue:
            'This address is outside our service area. Please try a different location.',
        }),
      );
      return;
    }
    onConfirm({
      label: details.formatted_address,
      lat: region.latitude,
      lng: region.longitude,
      state_id,
      postal_code: details?.postal_code ?? null,
    });
  };

  const softShadow = createSoftShadow(isDark);
  const hasNumber = hasStreetNumber(details?.formatted_address);
  const canConfirm =
    !geocoding &&
    !!details?.formatted_address &&
    !isCoordinateLabel(details?.formatted_address) &&
    hasNumber &&
    !!resolveStateId(states, details?.province, details?.province_short);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}>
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

        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            marginLeft: -22,
            marginTop: -52,
            alignItems: 'center',
          }}>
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
            }}>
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
          }}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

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
          }}>
          <Text variant="bodySmall" style={{ fontWeight: '600' }}>
            {t('address_modal.pick_your_address', {
              defaultValue: 'Pick your address',
            })}
          </Text>
        </View>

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
          }}>
          {locating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Feather name="crosshair" size={20} color={colors.primary} />
          )}
        </TouchableOpacity>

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
          }}>
          <View>
            <Text
              variant="caption"
              color="textMuted"
              style={{
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                fontSize: 11,
              }}>
              {t('address_modal.selected_location', {
                defaultValue: 'Selected location',
              })}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 4,
                gap: spacing.sm,
              }}>
              <Feather
                name={geocodeFailed ? 'alert-circle' : 'map-pin'}
                size={16}
                color={geocodeFailed ? '#EF4444' : colors.primary}
              />
              <Text
                variant="body"
                numberOfLines={3}
                ellipsizeMode="tail"
                style={{ flex: 1, fontWeight: '600' }}>
                {geocoding
                  ? t('address_modal.finding_address', {
                      defaultValue: 'Finding address…',
                    })
                  : geocodeFailed
                  ? t('address_modal.resolve_failed', {
                      defaultValue:
                        'Could not resolve this pin. Move the map slightly.',
                    })
                  : addressLabel ??
                    t('address_modal.move_map_hint', {
                      defaultValue: 'Move the map to pick a location',
                    })}
              </Text>
              {geocoding && (
                <ActivityIndicator size="small" color={colors.primary} />
              )}
            </View>
            {!!details?.formatted_address && !hasNumber && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 6,
                  marginTop: 6,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: '#FEF2F2',
                }}>
                <Feather name="alert-circle" size={13} color="#EF4444" />
                <Text
                  variant="caption"
                  style={{ flex: 1, fontSize: 11, color: '#991B1B' }}>
                  {t('address_modal.street_number_missing_inline', {
                    defaultValue:
                      'This pin resolved to a street without a house number. Zoom in or drag the pin onto the exact building.',
                  })}
                </Text>
              </View>
            )}
          </View>

          <Button
            label={t('address_modal.confirm_location', {
              defaultValue: 'Confirm location',
            })}
            onPress={confirm}
            size="lg"
            disabled={!canConfirm}
          />
        </View>
      </View>
    </Modal>
  );
};

export const AddressModal: React.FC<Props> = ({
  visible,
  initial,
  onClose,
  onConfirm,
  currentSnapshot,
  onRestoreSnapshot,
}) => {
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const states = useSelector(
    (s: RootState) =>
      s.data.authenticated?.states ?? s.data.unAuthenticated?.states ?? [],
  );

  const currentUserId = useSelector(
    (s: RootState) => s.data.authenticated?.user?.id ?? null,
  );
  const RECENT_KEY = recentKeyFor(currentUserId);

  const addressInputRef = useRef<TextInput>(null);

  const programmaticLabelRef = useRef(false);
  const [labelKey, setLabelKey] = useState(0);

  const [label, setLabel] = useState(initial?.label ?? '');
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(
    initial ? { latitude: initial.lat, longitude: initial.lng } : null,
  );
  const [resolvedStateId, setResolvedStateId] = useState<number | null>(
    initial?.state_id ?? null,
  );
  const [resolvedPostal, setResolvedPostal] = useState<string | null>(
    initial?.postal_code ?? null,
  );
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [recent, setRecent] = useState<RecentAddress[]>([]);

  const systemScheme = useColorScheme();
  const effectiveTheme =
    preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';
  const mapUI = isDark ? 'dark' : 'light';

  const softShadow = createSoftShadow(isDark);

  const setLabelProgrammatic = useCallback((next: string) => {
    programmaticLabelRef.current = true;
    setLabel(next);
    setLabelKey(k => k + 1);
  }, []);

  useEffect(() => {
    if (!programmaticLabelRef.current) return;
    programmaticLabelRef.current = false;

    const id = setTimeout(() => {
      const input: any = addressInputRef.current;
      if (!input) return;
      try {
        input.setNativeProps?.({ selection: { start: 0, end: 0 } });
      } catch {
        /* non-fatal */
      }
    }, 30);
    return () => clearTimeout(id);
  }, [label]);

  useEffect(() => {
    if (visible) {
      programmaticLabelRef.current = true;
      setLabel(initial?.label ?? '');
      setLabelKey(k => k + 1);
      setPin(
        initial ? { latitude: initial.lat, longitude: initial.lng } : null,
      );
      setResolvedStateId(initial?.state_id ?? null);
      setResolvedPostal(initial?.postal_code ?? null);
      setResolveError(null);
    }
  }, [visible, initial]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await storage.get<RecentAddress[]>(RECENT_KEY);
      if (cancelled) return;
      setRecent(Array.isArray(saved) ? saved.slice(0, 5) : []);
    })();
    return () => {
      cancelled = true;
    };
  }, [RECENT_KEY]);

  const persistRecent = async (entry: RecentAddress) => {
    const key = (r: RecentAddress) =>
      `${r.lat.toFixed(5)},${r.lng.toFixed(5)}`;
    const next = [
      entry,
      ...recent.filter(r => key(r) !== key(entry)),
    ].slice(0, 5);
    setRecent(next);
    await storage.set(RECENT_KEY, next);
  };

  const blurAddressInput = () => {
    Keyboard.dismiss();
    addressInputRef.current?.blur();
  };

  const resolveFromCoords = useCallback(
    async (lat: number, lng: number) => {
      setResolving(true);
      setResolveError(null);
      blurAddressInput();
      try {
        const det = await robustResolveCoords(lat, lng);
        if (!det?.formatted_address) {
          setResolveError(
            t('address_modal.resolve_coords_failed', {
              defaultValue:
                'We could not resolve this location to a real address. Try typing the address or moving the map.',
            }),
          );
          setPin({ latitude: lat, longitude: lng });
          setLabelProgrammatic('');
          setResolvedStateId(null);
          setResolvedPostal(null);
          return null;
        }
        const stateId = resolveStateId(
          states,
          det?.province,
          det?.province_short,
        );
        setLabelProgrammatic(det.formatted_address);
        setPin({ latitude: lat, longitude: lng });
        setResolvedStateId(stateId);
        setResolvedPostal(det.postal_code ?? null);
        return { label: det.formatted_address, lat, lng, stateId };
      } catch (err: any) {
        if (__DEV__) console.warn('[resolveFromCoords] error', err);
        setResolveError(
          t('address_modal.resolve_coords_failed_short', {
            defaultValue:
              'We could not resolve this location to a real address. Try typing the address instead.',
          }),
        );
        setPin({ latitude: lat, longitude: lng });
        setLabelProgrammatic('');
        setResolvedStateId(null);
        return null;
      } finally {
        setResolving(false);
      }
    },
    [states, t, setLabelProgrammatic],
  );

  const resolveFromText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setResolving(true);
      setResolveError(null);
      blurAddressInput();
      try {
        const det = await forwardGeocodeAddress(trimmed);
        if (
          !det ||
          !Number.isFinite(det.lat) ||
          !Number.isFinite(det.lng) ||
          isCoordinateLabel(det.formatted_address)
        ) {
          Alert.alert(
            t('address_modal.not_found_title', {
              defaultValue: 'Address not found',
            }),
            t('address_modal.not_found_body', {
              defaultValue:
                'We could not find that address. Try picking from the suggestions or on the map.',
            }),
          );
          return;
        }
        const stateId = resolveStateId(states, det.province, det.province_short);
        setLabelProgrammatic(det.formatted_address);
        setPin({ latitude: det.lat as number, longitude: det.lng as number });
        setResolvedStateId(stateId);
        setResolvedPostal(det.postal_code ?? null);
      } catch {
        Alert.alert(
          t('address_modal.not_found_title', {
            defaultValue: 'Address not found',
          }),
          t('address_modal.not_found_body_short', {
            defaultValue: 'Please try a different address.',
          }),
        );
      } finally {
        setResolving(false);
      }
    },
    [states, t, setLabelProgrammatic],
  );

  const handleAddressSelected = (details: PlaceDetails) => {
    if (
      !details?.formatted_address ||
      isCoordinateLabel(details.formatted_address)
    ) {
      return;
    }
    blurAddressInput();
    setLabelProgrammatic(details.formatted_address);
    if (Number.isFinite(details.lat) && Number.isFinite(details.lng)) {
      setPin({
        latitude: details.lat as number,
        longitude: details.lng as number,
      });
    }
    setResolvedStateId(
      resolveStateId(states, details.province, details.province_short),
    );
    setResolvedPostal(details.postal_code ?? null);
  };

  const handleSubmitEditing = () => {
    if (!label.trim()) return;
    if (pin && resolvedStateId) return;
    resolveFromText(label);
  };

  const useCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          t('errors.generic', { defaultValue: 'Something went wrong' }),
          t('address_modal.location_permission_denied', {
            defaultValue: 'Location permission denied.',
          }),
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;
      await resolveFromCoords(latitude, longitude);
    } catch {
      Alert.alert(
        t('errors.generic', { defaultValue: 'Something went wrong' }),
        t('address_modal.location_fetch_failed', {
          defaultValue: 'Could not fetch your location.',
        }),
      );
    } finally {
      setLocating(false);
    }
  };

  const pickRecent = async (item: RecentAddress) => {
    setResolveError(null);
    if (item.state_id) {
      blurAddressInput();
      setPin({ latitude: item.lat, longitude: item.lng });
      setLabelProgrammatic(item.sublabel ?? item.label);
      setResolvedStateId(item.state_id);
      setResolvedPostal(item.postal_code ?? null);
      if (item.snapshot && onRestoreSnapshot) {
        onRestoreSnapshot(item.snapshot);
      }
      return;
    }
    const resolved = await resolveFromCoords(item.lat, item.lng);
    if (resolved && item.snapshot && onRestoreSnapshot) {
      onRestoreSnapshot(item.snapshot);
    }
  };

  /* ───────── Derived validation state ───────── */

  const trimmedLabel = label.trim();
  const labelMissingNumber =
    trimmedLabel.length > 0 && !isCoordinateLabel(trimmedLabel) && !hasStreetNumber(trimmedLabel);
  const hasPin = !!pin;
  const hasState = !!resolvedStateId;

  const canConfirm =
    hasPin &&
    !!trimmedLabel &&
    !isCoordinateLabel(trimmedLabel) &&
    !labelMissingNumber &&
    hasState &&
    !resolving;

  const confirm = async () => {
    if (!pin) return;

    // NEW: hard-stop before writing anything if the street number is missing.
    if (!hasStreetNumber(label)) {
      Alert.alert(
        t('address_modal.street_number_required_title', {
          defaultValue: 'Street number required',
        }),
        t('address_modal.street_number_required_body_typed', {
          defaultValue:
            'Please include the house number (for example, "123 Main Street"). We need this so your cleaner can find the right door.',
        }),
      );
      return;
    }

    if (!resolvedStateId) {
      Alert.alert(
        t('address_modal.not_supported_title', {
          defaultValue: 'Location not supported',
        }),
        t('address_modal.not_supported_body_short', {
          defaultValue:
            'We could not match this address to a supported province. Please try a different address.',
        }),
      );
      return;
    }
    await persistRecent({
      id: String(Date.now()),
      label: t('address_modal.recent_label', { defaultValue: 'Address' }),
      sublabel: label,
      lat: pin.latitude,
      lng: pin.longitude,
      icon: 'map-pin',
      state_id: resolvedStateId,
      postal_code: resolvedPostal,
      snapshot: currentSnapshot,
    });
    onConfirm({
      label,
      lat: pin.latitude,
      lng: pin.longitude,
      state_id: resolvedStateId,
      postal_code: resolvedPostal,
    });
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}>
        <Screen padded={false}>
          <View style={{ paddingHorizontal: spacing.md }}>
            <AppBar
              title={t('home.address_label', { defaultValue: 'Address' })}
              onBack={onClose}
            />
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={{
                padding: spacing.md,
                paddingBottom: spacing.huge,
                gap: spacing.md,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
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
                  }}>
                  {t('address_modal.cleaning_address', {
                    defaultValue: 'Cleaning address',
                  })}
                </Text>
                <Text variant="h3" style={{ fontSize: 20, lineHeight: 26 }}>
                  {t('address_modal.where_should_we_clean', {
                    defaultValue: 'Where should we clean?',
                  })}
                </Text>
              </View>

              <AddressInput
                key={`addr-input-${labelKey}`}
                ref={addressInputRef}
                label={t('home.address_label', { defaultValue: 'Address' })}
                placeholder={t('home.address_placeholder', {
                  defaultValue: 'Enter your address',
                })}
                value={label}
                onChangeText={text => {
                  programmaticLabelRef.current = false;
                  setLabel(text);
                  setResolveError(null);
                }}
                onAddressSelected={handleAddressSelected}
                onSubmitEditing={handleSubmitEditing}
                onBlur={handleSubmitEditing}
              />

              {pin && label.trim() && !resolving && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: `${colors.primary}0A`,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: `${colors.primary}33`,
                  }}>
                  <Feather
                    name="map-pin"
                    size={13}
                    color={colors.primary}
                    style={{ marginTop: 2 }}
                  />
                  <Text
                    numberOfLines={2}
                    ellipsizeMode="tail"
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: '600',
                      color: colors.textPrimary,
                    }}>
                    {label}
                  </Text>
                </View>
              )}

              {/* NEW: inline "missing street number" hint, shown as the user types */}
              {labelMissingNumber && !resolving && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: '#FEF2F2',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: '#FECACA',
                  }}>
                  <Feather name="alert-circle" size={14} color="#EF4444" />
                  <Text
                    variant="caption"
                    style={{ flex: 1, fontSize: 12, color: '#991B1B' }}>
                    {t('address_modal.street_number_missing_inline', {
                      defaultValue:
                        'Please add the house number (e.g. 123 Main Street) so your cleaner can find the right door.',
                    })}
                  </Text>
                </View>
              )}

              {resolving && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                  }}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ fontSize: 11 }}>
                    {t('address_modal.resolving', {
                      defaultValue: 'Resolving address…',
                    })}
                  </Text>
                </View>
              )}

              {resolveError && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: '#FEF2F2',
                  }}>
                  <Feather name="alert-circle" size={14} color="#EF4444" />
                  <Text
                    variant="caption"
                    style={{ flex: 1, fontSize: 11, color: '#991B1B' }}>
                    {resolveError}
                  </Text>
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <TouchableOpacity
                  onPress={useCurrentLocation}
                  activeOpacity={0.8}
                  disabled={locating || resolving}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.sm,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    gap: spacing.xs,
                    opacity: locating || resolving ? 0.6 : 1,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(0,0,0,0.03)',
                    ...softShadow,
                  }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: `${colors.primary}15`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    {locating ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Feather
                        name="crosshair"
                        size={18}
                        color={colors.primary}
                      />
                    )}
                  </View>
                  <Text
                    variant="bodySmall"
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      marginTop: 2,
                    }}>
                    {locating
                      ? t('address_modal.locating', { defaultValue: 'Locating…' })
                      : t('address_modal.use_current_location', {
                          defaultValue: 'Use current\nlocation',
                        })}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setMapPickerOpen(true)}
                  activeOpacity={0.8}
                  disabled={resolving}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.sm,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    gap: spacing.xs,
                    opacity: resolving ? 0.6 : 1,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(0,0,0,0.03)',
                    ...softShadow,
                  }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: `${colors.primary}15`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Feather name="map" size={18} color={colors.primary} />
                  </View>
                  <Text
                    variant="bodySmall"
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      marginTop: 2,
                    }}>
                    {t('address_modal.find_on_map', {
                      defaultValue: 'Find address\non map',
                    })}
                  </Text>
                </TouchableOpacity>
              </View>

              {pin && !locating && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 4,
                  }}>
                  <Feather
                    name={
                      resolvedStateId && !labelMissingNumber
                        ? 'check-circle'
                        : 'alert-circle'
                    }
                    size={12}
                    color={
                      resolvedStateId && !labelMissingNumber
                        ? colors.primary
                        : '#EF4444'
                    }
                  />
                  <Text
                    variant="caption"
                    color="textMuted"
                    numberOfLines={2}
                    style={{ flex: 1, fontSize: 11 }}>
                    {labelMissingNumber
                      ? t('address_modal.street_number_missing', {
                          defaultValue:
                            'Add the house number to continue.',
                        })
                      : resolvedStateId
                      ? t('address_modal.address_supported', {
                          defaultValue: 'This address is supported.',
                        })
                      : t('address_modal.pick_valid_address', {
                          defaultValue:
                            'Please pick a valid Canadian address.',
                        })}
                  </Text>
                </View>
              )}

              <View style={{ marginTop: spacing.xs }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: spacing.sm,
                  }}>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                      fontWeight: '600',
                    }}>
                    {t('home.recent_addresses', {
                      defaultValue: 'Recent addresses',
                    })}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ fontSize: 10 }}>
                    {t('address_modal.tap_to_select', {
                      defaultValue: 'Tap to select',
                    })}
                  </Text>
                </View>

                <View style={{ gap: spacing.sm }}>
                  {recent.length === 0 && (
                    <Text
                      variant="caption"
                      color="textMuted"
                      style={{ fontSize: 12 }}>
                      {t('address_modal.no_recent_addresses', {
                        defaultValue: 'No recent addresses yet.',
                      })}
                    </Text>
                  )}
                  {recent.map(r => {
                    const isActive =
                      !!pin &&
                      pin.latitude === r.lat &&
                      pin.longitude === r.lng;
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
                        }}>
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
                          }}>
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
                            }}>
                            {r.label}
                          </Text>
                          <Text
                            variant="caption"
                            color="textMuted"
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={{ marginTop: 1, fontSize: 11 }}>
                            {r.sublabel}
                          </Text>
                          {r.snapshot && (
                            <Text
                              variant="caption"
                              color="primary"
                              numberOfLines={1}
                              style={{
                                marginTop: 2,
                                fontSize: 10,
                                fontWeight: '600',
                              }}>
                              {t('address_modal.saved_details', {
                                defaultValue: '· Saved details',
                              })}
                            </Text>
                          )}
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
              }}>
              <Button
                label={
                  labelMissingNumber
                    ? t('address_modal.add_house_number', {
                        defaultValue: 'Add house number to continue',
                      })
                    : t('home.confirm_address', {
                        defaultValue: 'Confirm address',
                      })
                }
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
        initial={
          pin
            ? {
                label: label,
                lat: pin.latitude,
                lng: pin.longitude,
                state_id: resolvedStateId,
                postal_code: resolvedPostal,
              }
            : null
        }
        onClose={() => setMapPickerOpen(false)}
        onConfirm={addr => {
          blurAddressInput();
          setPin({ latitude: addr.lat, longitude: addr.lng });
          setLabelProgrammatic(addr.label);
          if (addr.state_id != null) setResolvedStateId(addr.state_id);
          if (addr.postal_code != null) setResolvedPostal(addr.postal_code);
          setMapPickerOpen(false);
          setResolveError(null);
        }}
        isDark={isDark}
        mapUI={mapUI}
      />
    </>
  );
};

export default AddressModal;