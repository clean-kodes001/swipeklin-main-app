// Customer/src/components/Profile/EditProfileScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
  FlatList,
  TextInput,
  Animated,
  Keyboard,
  Platform,
  LayoutChangeEvent,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getAllCountries,
  getStatesByCountryId,
  getCitiesByStateId,
} from 'react-native-country-state-city';

import { Text, Button, Screen, AppBar, Avatar } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { AddressInput } from '../Shared/AddressInput';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import { AppDispatch } from '../../state/store';
import { RootState } from '../../state/slices/rootReducer';
import { secureProfileEdit } from '../../state/actions/profile/secureProfileEdit';
import { unAuthenticated as fetchUnAuthenticated } from '../../state/actions/onboarding/unAuthenticated';
import { processError } from '../../lib/feedback/processError';
import { isEmail } from '../../lib/validators';
import { checkAvatar } from '../../lib/forms/fileValidation';
import { showToast } from '../../lib/feedback/showToast';
import CalendarPicker from '../../ui/pickers/CalendarPicker';
import { COUNTRIES, Country } from '../../domain/constants/countries';
import { uploadUserProfile } from '../../state/actions/profile/uploadUserProfile';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfile'>;

const GENDER_OPTIONS = [
  { id: 1, label: 'Male' },
  { id: 2, label: 'Female' },
  { id: 3, label: 'Other' },
];

const PHONE_DIGITS = 10;
const MIN_AGE = 18;
const POSTAL_REGEX = /^[A-Za-z0-9\s-]{3,10}$/;

const normalizePhone = (raw: string): string => {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  const withoutLeadingZeros = digits.replace(/^0+/, '');
  return withoutLeadingZeros.slice(0, PHONE_DIGITS);
};

const latestAllowedDobParts = () => {
  const now = new Date();
  return { month: now.getMonth(), year: now.getFullYear() - MIN_AGE };
};

const ageFromDob = (dob?: string | null): number | null => {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
};

const parseDobToParts = (dob?: string | null) => {
  if (!dob) {
    const cap = latestAllowedDobParts();
    return { day: null as number | null, month: cap.month, year: cap.year };
  }
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) {
    const cap = latestAllowedDobParts();
    return { day: null as number | null, month: cap.month, year: cap.year };
  }
  return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear() };
};

const normalize = (s?: string) => String(s ?? '').trim().toLowerCase();

// ─── Animated shake wrapper (retriggers on shakeKey change) ────────────────
const AnimatedField: React.FC<{
  shake?: boolean;
  shakeKey?: number;
  children: React.ReactNode;
}> = ({ shake, shakeKey, children }) => {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const lastKey = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!shake) return;
    if (shakeKey !== undefined && shakeKey === lastKey.current) return;
    lastKey.current = shakeKey;

    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shake, shakeKey, shakeAnim]);

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      {children}
    </Animated.View>
  );
};

// ─── Animated error text ───────────────────────────────────────────────────
const ErrorText: React.FC<{ message?: string; color: string }> = ({
  message,
  color,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const height = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: message ? 1 : 0,
        duration: 180,
        useNativeDriver: false,
      }),
      Animated.timing(height, {
        toValue: message ? 20 : 0,
        duration: 180,
        useNativeDriver: false,
      }),
    ]).start();
  }, [message, opacity, height]);

  return (
    <Animated.View style={{ height, opacity, overflow: 'hidden' }}>
      <Text
        variant="caption"
        style={{ color, fontWeight: '600', marginLeft: 12, marginTop: 4 }}
      >
        {message || ''}
      </Text>
    </Animated.View>
  );
};

// ─── Custom TextInput ──────────────────────────────────────────────────────
interface FieldProps {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  error?: string;
  keyboardType?: any;
  autoCapitalize?: any;
  maxLength?: number;
  autoCorrect?: boolean;
  colors: any;
  spacing: any;
  radius: any;
  errorRed: string;
  shakeKey?: number;
  /** Fires when the wrapped container lays out — used for auto-scroll. */
  onLayoutY?: (y: number) => void;
}

const Field: React.FC<FieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  keyboardType,
  autoCapitalize,
  maxLength,
  autoCorrect,
  colors,
  spacing,
  radius,
  errorRed,
  shakeKey,
  onLayoutY,
}) => {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? errorRed : focused ? colors.primary : colors.border;

  return (
    <AnimatedField shake={!!error} shakeKey={shakeKey}>
      <View
        style={{ marginBottom: spacing.xs }}
        onLayout={(e: LayoutChangeEvent) => onLayoutY?.(e.nativeEvent.layout.y)}
      >
        <Text
          variant="caption"
          style={{
            marginLeft: spacing.sm,
            marginBottom: 6,
            fontWeight: '600',
            color: error ? errorRed : colors.textMuted,
          }}
        >
          {label}
        </Text>
        <View
          style={{
            borderWidth: error ? 1.5 : 1,
            borderColor,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            paddingVertical: Platform.OS === 'ios' ? spacing.md : spacing.sm,
          }}
        >
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            maxLength={maxLength}
            autoCorrect={autoCorrect ?? false}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={{
              fontSize: 16,
              color: colors.textPrimary,
              padding: 0,
              margin: 0,
              height: 36,
            }}
          />
        </View>
        <ErrorText message={error} color={errorRed} />
      </View>
    </AnimatedField>
  );
};

// ─── Location row with clear button + animated hint tooltip ───────────────
interface LocationRowProps {
  value: string;
  placeholder: string;
  error?: string;
  colors: any;
  spacing: any;
  radius: any;
  errorRed: string;
  shakeKey?: number;
  onPress: () => void;
  onClear: () => void;
  isBlocked?: boolean;
  blockedMessage?: string;
  onBlockedPress?: () => void;
  onLayoutY?: (y: number) => void;
}

const LocationRow: React.FC<LocationRowProps> = ({
  value,
  placeholder,
  error,
  colors,
  spacing,
  radius,
  errorRed,
  shakeKey,
  onPress,
  onClear,
  isBlocked = false,
  blockedMessage,
  onBlockedPress,
  onLayoutY,
}) => {
  const hasValue = !!value;

  const [tipVisible, setTipVisible] = useState(false);
  const tipOpacity = useRef(new Animated.Value(0)).current;
  const tipTranslate = useRef(new Animated.Value(-6)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTooltip = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setTipVisible(true);
    Animated.parallel([
      Animated.timing(tipOpacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(tipTranslate, { toValue: 0, duration: 160, useNativeDriver: true }),
    ]).start();
    hideTimer.current = setTimeout(() => hideTooltip(), 2200);
  };

  const hideTooltip = () => {
    Animated.parallel([
      Animated.timing(tipOpacity, { toValue: 0, duration: 140, useNativeDriver: true }),
      Animated.timing(tipTranslate, { toValue: -6, duration: 140, useNativeDriver: true }),
    ]).start(() => setTipVisible(false));
  };

  useEffect(() => {
    if (!isBlocked && tipVisible) hideTooltip();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBlocked]);

  useEffect(() => {
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const handleMainPress = () => {
    if (isBlocked) {
      showTooltip();
      onBlockedPress?.();
      return;
    }
    onPress();
  };

  return (
    <AnimatedField shake={!!error} shakeKey={shakeKey}>
      <View
        onLayout={(e: LayoutChangeEvent) => onLayoutY?.(e.nativeEvent.layout.y)}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: error ? 1.5 : 1,
            borderColor: error ? errorRed : colors.border,
            borderRadius: radius.md,
            paddingLeft: spacing.md,
            paddingRight: spacing.xs,
            paddingVertical: spacing.sm,
            backgroundColor: colors.surface,
            minHeight: 52,
          }}
        >
          <TouchableOpacity
            onPress={handleMainPress}
            activeOpacity={0.7}
            style={{ flex: 1, paddingVertical: spacing.xs }}
          >
            <Text variant="body" color={hasValue ? 'textPrimary' : 'textMuted'}>
              {value || placeholder}
            </Text>
          </TouchableOpacity>

          {hasValue && !isBlocked && (
            <TouchableOpacity
              onPress={onClear}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: `${colors.textMuted}14`,
                marginRight: spacing.xs,
              }}
            >
              <Feather name="x" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleMainPress}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{
              width: 32,
              height: 32,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Feather
              name={isBlocked ? 'lock' : 'chevron-down'}
              size={isBlocked ? 14 : 18}
              color={error ? errorRed : colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        {tipVisible && blockedMessage && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: spacing.sm,
              right: spacing.sm,
              top: 56,
              opacity: tipOpacity,
              transform: [{ translateY: tipTranslate }],
              zIndex: 50,
            }}
          >
            <View
              style={{
                backgroundColor: '#1F2937',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radius.md,
                alignSelf: 'flex-start',
                maxWidth: '100%',
                shadowColor: '#000',
                shadowOpacity: 0.15,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 6,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Feather
                name="info"
                size={14}
                color="#FFFFFF"
                style={{ marginRight: spacing.xs }}
              />
              <Text
                variant="caption"
                style={{ color: '#FFFFFF', fontWeight: '600', flexShrink: 1 }}
              >
                {blockedMessage}
              </Text>
            </View>
          </Animated.View>
        )}

        <ErrorText message={error} color={errorRed} />
      </View>
    </AnimatedField>
  );
};

// ─── Searchable picker modal ───────────────────────────────────────────────
interface PickerModalProps {
  visible: boolean;
  title: string;
  data: any[];
  selectedName?: string;
  onClose: () => void;
  onSelect: (item: any) => void;
  colors: any;
  spacing: any;
  radius: any;
  insets: any;
}

const PickerModal: React.FC<PickerModalProps> = ({
  visible,
  title,
  data,
  selectedName,
  onClose,
  onSelect,
  colors,
  spacing,
  radius,
  insets,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) setQuery('');
  }, [visible]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((item) =>
      String(item.name ?? '').toLowerCase().includes(q),
    );
  }, [data, query]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            height: '88%',
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.border,
              marginBottom: spacing.sm,
            }}
          />

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
            }}
          >
            <Text variant="title">{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginHorizontal: spacing.lg,
              marginBottom: spacing.sm,
              paddingHorizontal: spacing.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background ?? colors.surface,
            }}
          >
            <Feather name="search" size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search…"
              placeholderTextColor={colors.textMuted}
              autoCorrect={false}
              style={{
                flex: 1,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.sm,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Feather name="x-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item, index) => String(item.id ?? item.name ?? index)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.xs,
              paddingBottom: spacing.xl,
            }}
            initialNumToRender={15}
            renderItem={({ item }) => {
              const isActive = item.name === selectedName;
              return (
                <TouchableOpacity
                  onPress={() => onSelect(item)}
                  activeOpacity={0.7}
                  style={{
                    minHeight: 56,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.md,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: isActive
                      ? colors.primaryLight ?? 'rgba(0,0,0,0.03)'
                      : 'transparent',
                    borderRadius: radius.sm ?? 8,
                  }}
                >
                  <Text
                    variant="body"
                    color={isActive ? 'primary' : 'textPrimary'}
                    style={{
                      fontWeight: isActive ? '700' : '400',
                      fontSize: 16,
                      flex: 1,
                    }}
                    numberOfLines={2}
                  >
                    {item.name}
                  </Text>
                  {isActive && (
                    <Feather
                      name="check"
                      size={20}
                      color={colors.primary}
                      style={{ marginLeft: spacing.sm }}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={{ paddingVertical: spacing.xl }}>
                <Text variant="bodySmall" color="textMuted" align="center">
                  No options available
                </Text>
              </View>
            }
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ─── Main component ────────────────────────────────────────────────────────
export default function EditProfileScreen({navigation}) {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const ERROR_RED =
    (colors as any)?.danger ?? (colors as any)?.error ?? '#DC2626';

  const existing: any = useSelector((s: RootState) => s.user.user);
  const unAuthenticated: any = useSelector(
    (s: any) => s.data?.unAuthenticated ?? {},
  );

  const baselineRef = useRef<any>(existing ?? {});

  useEffect(() => {
    if (existing && existing !== baselineRef.current) {
      baselineRef.current = existing;
    }
  }, [existing]);

  const initialDob = parseDobToParts(existing?.dob);

  const [first, setFirst] = useState(existing?.first_name ?? '');
  const [last, setLast] = useState(existing?.last_name ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [phone, setPhone] = useState<string>(() =>
    normalizePhone(String(existing?.phone ?? '')),
  );
  const [address, setAddress] = useState(existing?.address ?? '');
  const [postalCode, setPostalCode] = useState(existing?.postal_code ?? '');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(
    existing?.avatar,
  );

  const [dob, setDob] = useState<string>(existing?.dob ?? '');
  const [dobDay, setDobDay] = useState<number | null>(initialDob.day);
  const [dobMonth, setDobMonth] = useState<number>(initialDob.month);
  const [dobYear, setDobYear] = useState<number>(initialDob.year);
  const [showCalendar, setShowCalendar] = useState(false);

  const [genderId, setGenderId] = useState<number>(
    typeof existing?.gender_id === 'number' ? existing.gender_id : 0,
  );

  const [country, setCountry] = useState<Country>(() => {
    try {
      const all = getAllCountries();
      if (existing?.country_id) {
        const match = COUNTRIES.find(c => {
          const pkg = all.find(
            (x: any) => x.name.toLowerCase() === c.name.toLowerCase(),
          );
          return String(pkg?.id) === String(existing.country_id);
        });
        if (match) return match;
      }
    } catch {
      /* ignore */
    }
    return COUNTRIES[2];
  });

  const [province, setProvince] = useState<string>('');
  const [provinceId, setProvinceId] = useState<number | null>(
    existing?.state_id ?? null,
  );
  const [city, setCity] = useState<string>('');
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shakeKey, setShakeKey] = useState(0);

  const [picker, setPicker] = useState<'country' | 'state' | 'city' | null>(
    null,
  );

  // ── Auto-scroll plumbing ───────────────────────────────────────────────
  const scrollRef = useRef<ScrollView>(null);
  // Stores y-offsets for each field inside the ScrollView.
  const fieldY = useRef<Record<string, number>>({});

  const registerFieldY = (key: string) => (y: number) => {
    fieldY.current[key] = y;
  };

  // Order matches the visual order of the form — first invalid field wins.
  const FIELD_ORDER = [
    'first',
    'last',
    'email',
    'phone',
    'dob',
    'gender',
    'country',
    'province',
    'city',
    'address',
    'postalCode',
  ] as const;

  const scrollToFirstError = (errs: Record<string, string>) => {
    const firstKey = FIELD_ORDER.find(k => errs[k]);
    if (!firstKey) return;
    const y = fieldY.current[firstKey];
    if (y === undefined) return;
    // Leave a bit of breathing room above the field
    const target = Math.max(0, y - 80);
    scrollRef.current?.scrollTo({ y: target, animated: true });
  };

  const packageCountryId = useMemo(() => {
    try {
      const all = getAllCountries();
      const match = all.find(
        (c: any) => c.name.toLowerCase() === country.name.toLowerCase(),
      );
      return match?.id ?? null;
    } catch {
      return null;
    }
  }, [country]);

  useEffect(() => {
    if (!packageCountryId) {
      setStates([]);
      setCities([]);
      return;
    }
    try {
      setStates(getStatesByCountryId(packageCountryId) ?? []);
    } catch {
      setStates([]);
    }
    setCities([]);
  }, [packageCountryId]);

  const selectedState = useMemo(
    () => states.find((s: any) => s.name === province),
    [states, province],
  );

  useEffect(() => {
    if (!selectedState) {
      setCities([]);
      return;
    }
    try {
      setCities(getCitiesByStateId(selectedState.id) ?? []);
    } catch {
      setCities([]);
    }
    setProvinceId(selectedState.id ?? null);
  }, [selectedState]);

  useEffect(() => {
    const hasLists =
      unAuthenticated?.countries?.length &&
      unAuthenticated?.states?.length &&
      unAuthenticated?.cities?.length;
    if (!hasLists) {
      dispatch(fetchUnAuthenticated() as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!existing) return;
    if (province || !states.length) return;
    if (existing.state_id && unAuthenticated?.states?.length) {
      const match = unAuthenticated.states.find(
        (s: any) => String(s.id) === String(existing.state_id),
      );
      if (match) {
        const localMatch = states.find(
          (s: any) => normalize(s.name) === normalize(match.name),
        );
        if (localMatch) setProvince(localMatch.name);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states, existing?.state_id]);

  useEffect(() => {
    if (!existing) return;
    if (city || !cities.length) return;
    if (existing.city_id && unAuthenticated?.cities?.length) {
      const match = unAuthenticated.cities.find(
        (c: any) => String(c.id) === String(existing.city_id),
      );
      if (match) {
        const localMatch = cities.find(
          (c: any) => normalize(c.name) === normalize(match.name),
        );
        if (localMatch) setCity(localMatch.name);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities, existing?.city_id]);

  const findBackendCountryId = (countryName: string): string | null => {
    if (!unAuthenticated?.countries?.length) return null;
    const match = unAuthenticated.countries.find(
      (c: any) => normalize(c.name) === normalize(countryName),
    );
    return match ? String(match.id) : null;
  };

  const findBackendStateId = (
    stateName: string,
    countryIdFallback?: string | null,
  ): string | null => {
    if (!unAuthenticated?.states?.length) return null;
    const countryName = country?.name ?? '';
    const countryMatch = unAuthenticated.countries?.find(
      (c: any) => normalize(c.name) === normalize(countryName),
    );
    const backendCountryId =
      countryIdFallback ?? (countryMatch ? String(countryMatch.id) : null);

    const match = unAuthenticated.states.find(
      (s: any) =>
        normalize(s.name) === normalize(stateName) &&
        (!backendCountryId || String(s.country_id) === backendCountryId),
    );
    return match ? String(match.id) : null;
  };

  const findBackendCityId = (
    cityName: string,
    stateIdFallback?: string | null,
  ): string | null => {
    if (!unAuthenticated?.cities?.length) return null;
    const match = unAuthenticated.cities.find(
      (c: any) =>
        normalize(c.name) === normalize(cityName) &&
        (!stateIdFallback || String(c.state_id) === stateIdFallback),
    );
    return match ? String(match.id) : null;
  };

  // ── Live validation ────────────────────────────────────────────────────
  const liveErrors = useMemo(() => {
    const next: Record<string, string> = {};

    if (!first.trim()) next.first = 'First name is required.';
    else if (first.trim().length < 2)
      next.first = 'First name must be at least 2 characters.';

    if (!last.trim()) next.last = 'Last name is required.';
    else if (last.trim().length < 2)
      next.last = 'Last name must be at least 2 characters.';

    if (!email.trim()) next.email = 'Email is required.';
    else if (!isEmail(email)) next.email = 'Enter a valid email address.';

    if (!phone.trim()) next.phone = 'Phone number is required.';
    else if (phone.length !== PHONE_DIGITS)
      next.phone = `Phone must be exactly ${PHONE_DIGITS} digits.`;

    if (!dob) {
      next.dob = 'Date of birth is required.';
    } else {
      const age = ageFromDob(dob);
      if (age === null) next.dob = 'Enter a valid date of birth.';
      else if (age < MIN_AGE)
        next.dob = `You must be at least ${MIN_AGE} years old.`;
    }

    if (!genderId) next.gender = 'Gender is required.';

    if (!country?.name) next.country = 'Country is required.';
    if (!province) next.province = 'State / province is required.';
    if (!city) next.city = 'City is required.';

    if (!address.trim()) next.address = 'Address is required.';

    if (!postalCode.trim()) {
      next.postalCode = 'Postal code is required.';
    } else if (!POSTAL_REGEX.test(postalCode.trim())) {
      next.postalCode = 'Enter a valid postal code.';
    }

    return next;
  }, [
    first,
    last,
    email,
    phone,
    dob,
    genderId,
    country,
    province,
    city,
    address,
    postalCode,
  ]);

  const isDirty = useMemo(() => {
    const base = baselineRef.current ?? existing ?? {};

    const currentCountryId = findBackendCountryId(country.name);
    const currentStateId = findBackendStateId(province);
    const currentCityId = findBackendCityId(city, currentStateId);
    const baselinePhone = normalizePhone(String(base?.phone ?? ''));

    return (
      first !== (base?.first_name ?? '') ||
      last !== (base?.last_name ?? '') ||
      email !== (base?.email ?? '') ||
      phone !== baselinePhone ||
      (address ?? '') !== (base?.address ?? '') ||
      (postalCode ?? '') !== (base?.postal_code ?? '') ||
      (dob ?? '') !== (base?.dob ?? '') ||
      genderId !== (base?.gender_id ?? 0) ||
      currentCountryId !== String(base?.country_id ?? '') ||
      currentStateId !== String(base?.state_id ?? '') ||
      currentCityId !== String(base?.city_id ?? '') ||
      avatarUri !== base?.avatar
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    first,
    last,
    email,
    phone,
    address,
    postalCode,
    dob,
    genderId,
    country,
    province,
    city,
    avatarUri,
    existing,
    unAuthenticated,
  ]);

  const requiresOtp =
    email !== (baselineRef.current?.email ?? '') ||
    phone !== normalizePhone(String(baselineRef.current?.phone ?? '')) ||
    (address ?? '') !== (baselineRef.current?.address ?? '') ||
    (postalCode ?? '') !== (baselineRef.current?.postal_code ?? '');

  const validate = () => {
    setErrors(liveErrors);
    setShakeKey(k => k + 1);

    const errorKeys = Object.keys(liveErrors);
    if (errorKeys.length > 0) {
      Keyboard.dismiss();
      showToast({ type: 0, message: liveErrors[errorKeys[0]] });
      // Scroll after render so the error text has settled and y offsets are stable.
      requestAnimationFrame(() => scrollToFirstError(liveErrors));
      return false;
    }
    return true;
  };

  const buildFlatPayload = () => {
    const backendCountryId = findBackendCountryId(country.name);
    const backendStateId = findBackendStateId(province, backendCountryId);
    const backendCityId = findBackendCityId(city, backendStateId);

    const payload: Record<string, any> = {
      first_name: first.trim(),
      last_name: last.trim(),
      other_name: existing?.other_name ?? '',
      email: email.trim(),
      phone: normalizePhone(phone),
      dob: dob,
      gender_id: String(genderId),
      address: address.trim(),
      postal_code: (postalCode || '').replace(/\s+/g, ''),
      distance: existing?.distance ?? '',
      country_code: country.code,
      province,
      city,
    };

    if (backendCountryId) payload.country_id = backendCountryId;
    if (backendStateId) payload.state_id = backendStateId;
    if (backendCityId) payload.city_id = backendCityId;

    return payload;
  };

  const captureBaselineFromForm = () => {
    const flat = buildFlatPayload();
    baselineRef.current = {
      ...(baselineRef.current ?? {}),
      first_name: flat.first_name,
      last_name: flat.last_name,
      other_name: flat.other_name,
      email: flat.email,
      phone: flat.phone,
      dob: flat.dob,
      gender_id: Number(flat.gender_id),
      address: flat.address,
      postal_code: flat.postal_code,
      country_id: flat.country_id ?? baselineRef.current?.country_id,
      state_id: flat.state_id ?? baselineRef.current?.state_id,
      city_id: flat.city_id ?? baselineRef.current?.city_id,
      avatar:
        avatarUri && avatarUri !== existing?.avatar
          ? avatarUri
          : baselineRef.current?.avatar,
    };
  };


  const save = async () => {
    if (!validate()) return;
    setSaving(true);

    console.log('requiresOtp',requiresOtp)

      try {
        const fd = new FormData();
        const flat = buildFlatPayload();
        Object.entries(flat).forEach(([k, v]) => {
          fd.append(k, String(v));
        });

        await dispatch(
          secureProfileEdit({
            data: fd,
            navigation,
            resending: true,
          }),
        ).unwrap();

        setSaving(false);

        navigation.navigate('EditProfileOtp', {
          pendingData: {
            flat,
            avatarUri:
              avatarUri && avatarUri !== existing?.avatar
                ? avatarUri
                : undefined,
          },
        } as any);
      } catch (err) {
        processError(err);
        setSaving(false);
      }
    

  };

  

  const handleBack = () => {
    if (isDirty) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
       navigation.goBack()
    }
  };

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission needed',
        'Photo library access is required to change your avatar.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      const check = checkAvatar({
        uri: asset.uri,
        fileName: asset.fileName ?? undefined,
        fileSize: asset.fileSize ?? undefined,
      });
      if (!check.valid) {
        showToast({ type: 0, message: check.error ?? 'Invalid image' });
        return;
      }
      setAvatarUri(asset.uri);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission needed',
        'Camera access is required to take a photo.',
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      const check = checkAvatar({
        uri: asset.uri,
        fileName: asset.fileName ?? undefined,
        fileSize: asset.fileSize ?? undefined,
      });
      if (!check.valid) {
        showToast({ type: 0, message: check.error ?? 'Invalid image' });
        return;
      }
      setAvatarUri(asset.uri);
    }
  };

  const removePhoto = () => {
    Alert.alert('Remove photo?', 'Your profile will show initials instead.', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.remove'),
        style: 'destructive',
        onPress: () => setAvatarUri(undefined),
      },
    ]);
  };

  const openPickerOptions = () => {
    Alert.alert('Change profile photo', undefined, [
      { text: 'Take photo', onPress: takePhoto },
      { text: 'Choose from library', onPress: pickFromLibrary },
      ...(avatarUri
        ? [
            {
              text: t('common.remove'),
              style: 'destructive' as const,
              onPress: removePhoto,
            },
          ]
        : []),
      { text: t('common.cancel'), style: 'cancel' as const },
    ]);
  };

  const handleSelectDay = (day: number, _formatted: string) => {
    const mm = String(dobMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const iso = `${dobYear}-${mm}-${dd}`;

    const age = ageFromDob(iso);
    if (age !== null && age < MIN_AGE) {
      setErrors(prev => ({
        ...prev,
        dob: `You must be at least ${MIN_AGE} years old.`,
      }));
      showToast({
        type: 0,
        message: `You must be at least ${MIN_AGE} years old.`,
      });
      return;
    }

    setDobDay(day);
    setDob(iso);
    setErrors(prev => {
      const next = { ...prev };
      delete next.dob;
      return next;
    });
    setShowCalendar(false);
  };

  const dobDisplay = dob
    ? new Date(dob).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  const openList = (which: 'country' | 'state' | 'city') => {
    Keyboard.dismiss();
    if (which === 'state' && !states.length) {
      showToast({ type: 0, message: 'Pick a country first' });
      return;
    }
    if (which === 'city' && !cities.length) {
      showToast({ type: 0, message: 'Pick a state first' });
      return;
    }
    setPicker(which);
  };

  const pickerData: any[] =
    picker === 'country' ? COUNTRIES : picker === 'state' ? states : cities;

  const pickerTitle =
    picker === 'country'
      ? 'Select country'
      : picker === 'state'
      ? 'Select state / province'
      : 'Select city';

  const selectedName =
    picker === 'country' ? country?.name : picker === 'state' ? province : city;

  const onPick = (item: any) => {
    if (picker === 'country') {
      setCountry(item);
      setProvince('');
      setProvinceId(null);
      setCity('');
      clearError('country');
      clearError('province');
      clearError('city');
    } else if (picker === 'state') {
      setProvince(item.name);
      setProvinceId(item.id ?? null);
      setCity('');
      clearError('province');
      clearError('city');
    } else if (picker === 'city') {
      setCity(item.name);
      clearError('city');
    }
    setPicker(null);
  };

  // ── Cascading location clears ──────────────────────────────────────────
  const clearCountry = () => {
    setCountry(COUNTRIES[2]);
    setProvince('');
    setProvinceId(null);
    setCity('');
    clearError('province');
    clearError('city');
  };

  const clearState = () => {
    setProvince('');
    setProvinceId(null);
    setCity('');
    clearError('province');
    clearError('city');
  };

  const clearCity = () => {
    setCity('');
    clearError('city');
  };

  const clearAllLocation = () => {
    clearState();
  };

  const handleAddressSelected = (details: any) => {
    setAddress(details.formatted_address ?? '');
    if (details.postal_code) setPostalCode(details.postal_code);
    if ((details.formatted_address ?? '').trim()) clearError('address');
    if ((details.postal_code ?? '').trim()) clearError('postalCode');

    const countryName = normalize(details.country);
    const provinceName = normalize(details.province);
    const cityName = normalize(details.city);
    const countryCode = normalize(details.country_code);

    if (!countryName && !countryCode) return;

    const matchedCountry =
      COUNTRIES.find(
        c =>
          normalize(c.name) === countryName ||
          normalize(c.code) === countryCode ||
          normalize((c as any).iso) === countryCode,
      ) ?? null;

    if (matchedCountry) {
      setCountry(matchedCountry);
      setProvince('');
      setProvinceId(null);
      setCity('');
      clearError('country');
    }

    if (provinceName) {
      setTimeout(() => {
        try {
          const all = getAllCountries();
          const pkg = all.find(
            (c: any) =>
              c.name.toLowerCase() ===
              (matchedCountry?.name ?? '').toLowerCase(),
          );
          const stateList = pkg ? getStatesByCountryId(pkg.id) ?? [] : [];
          const matchedState = stateList.find(
            (s: any) => normalize(s.name) === provinceName,
          );
          if (matchedState) {
            setProvince(matchedState.name);
            setProvinceId(matchedState.id ?? null);
            clearError('province');

            if (cityName) {
              const cityList = getCitiesByStateId(matchedState.id) ?? [];
              const matchedCity = cityList.find(
                (c: any) => normalize(c.name) === cityName,
              );
              if (matchedCity) {
                setCity(matchedCity.name);
                clearError('city');
              }
            }
          }
        } catch {
          /* ignore */
        }
      }, 0);
    }
  };

  const clearError = (field: string) => {
    setErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // ── Section header helper ─────────────────────────────────────────────
  const SectionHeader: React.FC<{ title: string; rightSlot?: React.ReactNode }> = ({
    title,
    rightSlot,
  }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.lg,
        marginBottom: spacing.xs,
        paddingHorizontal: spacing.sm,
      }}
    >
      <Text
        variant="caption"
        color="textMuted"
        style={{
          textTransform: 'uppercase',
          letterSpacing: 0.6,
          fontSize: 11,
          fontWeight: '700',
        }}
      >
        {title}
      </Text>
      {rightSlot}
    </View>
  );

  const hasAnyLocation = !!(province || city);

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={t('profile.edit')} onBack={handleBack} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge + 200,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={16}
      >
        {/* Avatar */}
        <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
          <TouchableOpacity
            onPress={openPickerOptions}
            activeOpacity={0.85}
            style={{ position: 'relative' }}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 50,
                  backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
                }}
              />
            ) : (
              <Avatar name={`${first} ${last}`} size={100} />
            )}

            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 3,
                borderColor: colors.surface ?? '#FFFFFF',
              }}
            >
              <Feather name="camera" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={openPickerOptions} activeOpacity={0.7}>
            <Text
              variant="bodySmall"
              color="primary"
              style={{ marginTop: spacing.sm, fontWeight: '600' }}
            >
              Change profile photo
            </Text>
          </TouchableOpacity>
        </View>

        {/* Personal info */}
        <SectionHeader title="Personal info" />

        <Field
          label={t('profile.fields.first_name')}
          value={first}
          onChangeText={text => {
            setFirst(text);
            if (text.trim().length >= 2) clearError('first');
          }}
          placeholder="Enter first name"
          error={errors.first}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('first')}
        />

        <Field
          label={t('profile.fields.last_name')}
          value={last}
          onChangeText={text => {
            setLast(text);
            if (text.trim().length >= 2) clearError('last');
          }}
          placeholder="Enter last name"
          error={errors.last}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('last')}
        />

        <Field
          label={t('profile.fields.email')}
          value={email}
          onChangeText={text => {
            setEmail(text);
            if (isEmail(text)) clearError('email');
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('email')}
        />

        <Field
          label={t('profile.fields.phone')}
          value={phone}
          onChangeText={text => {
            const normalized = normalizePhone(text);
            setPhone(normalized);
            if (normalized.length === PHONE_DIGITS) clearError('phone');
          }}
          placeholder="10-digit phone number"
          keyboardType="number-pad"
          maxLength={PHONE_DIGITS}
          error={errors.phone}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('phone')}
        />

        {/* DOB */}
        <SectionHeader title="Date of birth" />

        <View onLayout={e => registerFieldY('dob')(e.nativeEvent.layout.y)}>
          <AnimatedField shake={!!errors.dob} shakeKey={shakeKey}>
            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                setShowCalendar(true);
              }}
              activeOpacity={0.7}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: errors.dob ? 1.5 : 1,
                borderColor: errors.dob ? ERROR_RED : colors.border,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.md,
                backgroundColor: colors.surface,
              }}
            >
              <Text
                variant="body"
                style={{
                  color: errors.dob
                    ? ERROR_RED
                    : dobDisplay
                    ? colors.textPrimary
                    : colors.textMuted,
                }}
              >
                {dobDisplay || 'Select date'}
              </Text>
              <Feather
                name="calendar"
                size={18}
                color={errors.dob ? ERROR_RED : colors.textMuted}
              />
            </TouchableOpacity>
            <ErrorText message={errors.dob} color={ERROR_RED} />
          </AnimatedField>
        </View>

        {/* Gender */}
        <SectionHeader title="Gender" />

        <View onLayout={e => registerFieldY('gender')(e.nativeEvent.layout.y)}>
          <AnimatedField shake={!!errors.gender} shakeKey={shakeKey}>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
              {GENDER_OPTIONS.map(g => {
                const active = genderId === g.id;
                return (
                  <TouchableOpacity
                    key={g.id}
                    onPress={() => {
                      setGenderId(g.id);
                      clearError('gender');
                    }}
                    activeOpacity={0.8}
                    style={{
                      flex: 1,
                      paddingVertical: spacing.md,
                      borderRadius: radius.md,
                      borderWidth: active ? 1.5 : 1,
                      borderColor: active
                        ? colors.primary
                        : errors.gender
                        ? ERROR_RED
                        : colors.border,
                      backgroundColor: active ? colors.primary : colors.surface,
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      variant="body"
                      style={{
                        color: active ? '#FFFFFF' : colors.textPrimary,
                        fontWeight: '600',
                      }}
                    >
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <ErrorText message={errors.gender} color={ERROR_RED} />
          </AnimatedField>
        </View>

        {/* Location */}
        <SectionHeader
          title="Location"
          rightSlot={
            hasAnyLocation ? (
              <TouchableOpacity
                onPress={clearAllLocation}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text
                  variant="caption"
                  color="primary"
                  style={{ fontWeight: '700' }}
                >
                  Clear
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />

        <LocationRow
          value={country?.name ?? ''}
          placeholder="Select country"
          onPress={() => openList('country')}
          onClear={clearCountry}
          error={errors.country}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('country')}
        />

        <LocationRow
          value={province}
          placeholder="Select state / province"
          onPress={() => openList('state')}
          onClear={clearState}
          error={errors.province}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          isBlocked={!states.length}
          blockedMessage="Select a country first to choose a state."
          onLayoutY={registerFieldY('province')}
        />

        <LocationRow
          value={city}
          placeholder="Select city"
          onPress={() => openList('city')}
          onClear={clearCity}
          error={errors.city}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          isBlocked={!cities.length}
          blockedMessage={
            !province
              ? 'Select a state first to choose a city.'
              : 'No cities available for this state.'
          }
          onLayoutY={registerFieldY('city')}
        />

        {/* Address */}
        <SectionHeader title="Address" />

        <View onLayout={e => registerFieldY('address')(e.nativeEvent.layout.y)}>
          <AddressInput
            label={t('profile.fields.address')}
            value={address}
            onChangeText={text => {
              setAddress(text);
              if (text.trim()) clearError('address');
            }}
            onAddressSelected={handleAddressSelected}
            countryCode={(country?.code ?? 'CA').toLowerCase()}
            error={errors.address}
            shakeKey={shakeKey}
          />
        </View>

        <Field
          label="Postal code"
          value={postalCode}
          onChangeText={text => {
            setPostalCode(text);
            if (POSTAL_REGEX.test(text.trim())) clearError('postalCode');
          }}
          placeholder="A1A 1A1"
          autoCapitalize="characters"
          error={errors.postalCode}
          colors={colors}
          spacing={spacing}
          radius={radius}
          errorRed={ERROR_RED}
          shakeKey={shakeKey}
          onLayoutY={registerFieldY('postalCode')}
        />

        {/* Save — always active */}
        <Button
          label={saving ? 'Saving…' : requiresOtp ? 'Update' : t('common.save')}
          onPress={save}
          size="lg"
          loading={saving}
          style={{ marginTop: spacing.md }}
        />
        <Button
          label={t('common.cancel')}
          variant="ghost"
          onPress={handleBack}
          size="lg"
        />
      </ScrollView>

      {/* DOB modal */}
      <Modal
        visible={showCalendar}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCalendar(false)}
        statusBarTranslucent
      >
        <Pressable
          onPress={() => setShowCalendar(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: spacing.lg,
          }}
        >
          <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 420 }}>
            <CalendarPicker
              month={dobMonth}
              year={dobYear}
              selectedDay={dobDay}
              onSelectDay={handleSelectDay}
              onChangeMonth={(m, y) => {
                setDobMonth(m);
                setDobYear(y);
              }}
              onClear={() => {
                setDob('');
                setDobDay(null);
                clearError('dob');
                setShowCalendar(false);
              }}
              minAge={MIN_AGE}
            />
            <TouchableOpacity
              onPress={() => setShowCalendar(false)}
              activeOpacity={0.8}
              style={{
                marginTop: spacing.md,
                paddingVertical: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                alignItems: 'center',
              }}
            >
              <Text variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Searchable country/state/city picker */}
      <PickerModal
        visible={picker !== null}
        title={pickerTitle}
        data={pickerData}
        selectedName={selectedName}
        onClose={() => setPicker(null)}
        onSelect={onPick}
        colors={colors}
        spacing={spacing}
        radius={radius}
        insets={insets}
      />
    </Screen>
  );
}