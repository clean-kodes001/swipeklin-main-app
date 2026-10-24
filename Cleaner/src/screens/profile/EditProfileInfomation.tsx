// src/screens/profile/EditProfileInfomation.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Input, Button, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState, AppDispatch } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/types';
import type { User } from '../../domain/models/user';
import CalendarPicker from '../../../../Customer/src/ui/pickers/CalendarPicker';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfile'>;
type Route = RouteProp<ProfileStackParamList, 'EditProfile'>;

const OTP_FIELDS = ['email', 'phone', 'address'];

const GENDERS: User['gender'][] = ['Male', 'Female', 'Other'];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December', 
];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ── helpers ─────────────────────────────────────────────────────────
const toIsoDate = (d: Date | null): string => {
  if (!d) return '';
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const parseIsoDate = (iso?: string): Date | null => {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
};

const formatDisplayDate = (iso?: string): string => {
  const d = parseIsoDate(iso);
  if (!d) return '';
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

// ── component ───────────────────────────────────────────────────────
export default function EditProfileScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const { itemID, title } = route.params;
  const user = useSelector((s: RootState) => s.user.user);

  // ── initial value per field ────────────────────────────────────
  const initialValue = useMemo(() => {
    switch (itemID) {
      case 'email':    return user?.email ?? '';
      case 'phone':    return user?.phone ?? '';
      case 'address':  return user?.address ?? '';
      case 'distance': return user?.distance ? String(user.distance) : '';
      case 'gender':   return user?.gender ?? '';
      case 'dob':      return user?.dob ?? '';
      case 'name':     return user?.name ?? `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim();
      default:         return '';
    }
  }, [itemID, user]);

  const [value, setValue] = useState(initialValue);
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatar ?? null);
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  // pickers state
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [genderPickerOpen, setGenderPickerOpen] = useState(false);
  const [dobPickerOpen, setDobPickerOpen] = useState(false);

  const needsOtp = OTP_FIELDS.includes(itemID);

  const isDirty =
    itemID === 'avatar'
      ? avatarUri !== (user?.avatar ?? null)
      : value !== initialValue;

  const canSave = isDirty && !saving;

  // ── validation ────────────────────────────────────────────────
  const validate = (): boolean => {
    if (itemID === 'avatar') return true; // no text to validate
    if (!value.trim()) {
      setError(t('errors.required_field', { defaultValue: 'This field is required' }));
      return false;
    }
    if (itemID === 'email' && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{3,}$/.test(value.trim())) {
      setError(t('errors.email_invalid', { defaultValue: 'Enter a valid email' }));
      return false;
    }
    if (itemID === 'phone' && !/^\+?[0-9\s-]{7,15}$/.test(value.trim())) {
      setError(t('errors.phone_invalid', { defaultValue: 'Enter a valid phone number' }));
      return false;
    }
    if (itemID === 'distance' && (!Number.isFinite(Number(value)) || Number(value) <= 0)) {
      setError(t('errors.distance_invalid', { defaultValue: 'Enter a valid distance' }));
      return false;
    }
    setError(undefined);
    return true;
  };

  // ── save ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 500));

    if (needsOtp) {
      navigation.navigate('EditProfileOtp', {
        data: { field: itemID, value: value.trim() },
      });
      setSaving(false);
      return;
    }

    // Demo: merge into user and persist locally
    const patch: Partial<User> = {};
    switch (itemID) {
      case 'avatar':   patch.avatar = avatarUri; break;
      case 'distance': patch.distance = Number(value); break;
      case 'gender':   patch.gender = value as User['gender']; break;
      case 'dob':      patch.dob = value; break;
      case 'name': {
        const parts = value.trim().split(/\s+/);
        patch.first_name = parts[0] ?? '';
        patch.last_name = parts.slice(1).join(' ') ?? '';
        break;
      }
    }

    dispatch({ type: 'user/setUser', payload: { ...user, ...patch } });
    setSaving(false);
    navigation.goBack();
  };

  // ── avatar picker actions ─────────────────────────────────────
  const takeSelfie = async () => {
    setAvatarPickerOpen(false);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
      );
      return;
    }
    const r = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      cameraType: ImagePicker.CameraType.front,
    });
    if (!r.canceled && r.assets[0]?.uri) setAvatarUri(r.assets[0].uri);
  };

  const pickFromGallery = async () => {
    setAvatarPickerOpen(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
      );
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!r.canceled && r.assets[0]?.uri) setAvatarUri(r.assets[0].uri);
  };

  const removeAvatar = () => {
    setAvatarPickerOpen(false);
    setAvatarUri(null);
  };

  // ── placeholder per field ─────────────────────────────────────
  const placeholder = useMemo(() => {
    switch (itemID) {
      case 'email':    return t('profile.placeholder.email', { defaultValue: 'you@example.com' });
      case 'phone':    return t('profile.placeholder.phone', { defaultValue: '+1 306 555 0100' });
      case 'address':  return t('profile.placeholder.address', { defaultValue: 'Enter your address' });
      case 'distance': return t('profile.placeholder.distance', { defaultValue: 'e.g. 25' });
      case 'name':     return 'Ada Okafor';
      default:         return '';
    }
  }, [itemID, t]);

  const keyboardType = useMemo<Parameters<typeof Input>[0]['keyboardType']>(() => {
    switch (itemID) {
      case 'email':    return 'email-address';
      case 'phone':    return 'phone-pad';
      case 'distance': return 'numeric';
      default:         return 'default';
    }
  }, [itemID]);

  const leftIcon = useMemo<Parameters<typeof Input>[0]['leftIcon']>(() => {
    switch (itemID) {
      case 'email':    return 'mail';
      case 'phone':    return 'phone';
      case 'address':  return 'map-pin';
      case 'distance': return 'navigation';
      case 'name':     return 'user';
      default:         return undefined;
    }
  }, [itemID]);

  // ── render per field type ─────────────────────────────────────
  const renderField = () => {
    // ── avatar ─────────────────────────────────────────────────
    if (itemID === 'avatar') {
      return (
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setAvatarPickerOpen(true)}
              style={{
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: colors.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: colors.border,
              }}
            >
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <Feather name="camera" size={36} color={colors.primary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setAvatarPickerOpen(true)}
              activeOpacity={0.7}
              style={{ marginTop: spacing.md }}
            >
              <Text
                variant="bodySmall"
                color="primary"
                style={{ fontWeight: '600' }}
              >
                {avatarUri
                  ? t('profile.avatar.change', { defaultValue: 'Change photo' })
                  : t('profile.avatar.add', { defaultValue: 'Add a photo' })}
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
      );
    }

    // ── gender ─────────────────────────────────────────────────
    if (itemID === 'gender') {
      return (
        <Card>
          <Text variant="label" color="textSecondary" style={{ marginBottom: spacing.sm }}>
            {t('profile.fields.gender', { defaultValue: 'Gender' })}
          </Text>
          <TouchableOpacity
            onPress={() => setGenderPickerOpen(true)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: 52,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              paddingHorizontal: spacing.md,
              gap: spacing.sm,
            }}
          >
            <Feather name="users" size={16} color={colors.primary} />
            <Text
              variant="body"
              color={value ? 'textPrimary' : 'textMuted'}
              style={{ flex: 1 }}
            >
              {value || t('profile.selectGender', { defaultValue: 'Select gender' })}
            </Text>
            <Feather name="chevron-down" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>
      );
    }

    // ── date of birth ──────────────────────────────────────────
    if (itemID === 'dob') {
      return (
        <Card>
          <Text variant="label" color="textSecondary" style={{ marginBottom: spacing.sm }}>
            {t('profile.fields.dob', { defaultValue: 'Date of birth' })}
          </Text>
          <TouchableOpacity
            onPress={() => setDobPickerOpen(true)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: 52,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              paddingHorizontal: spacing.md,
              gap: spacing.sm,
            }}
          >
            <Feather name="calendar" size={16} color={colors.primary} />
            <Text
              variant="body"
              color={value ? 'textPrimary' : 'textMuted'}
              style={{ flex: 1 }}
            >
              {value
                ? formatDisplayDate(value)
                : t('profile.placeholder.dob', { defaultValue: 'Select date of birth' })}
            </Text>
            <Feather name="chevron-down" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>
      );
    }

    // ── text fields (name / email / phone / address / distance) ──
    return (
      <Card>
        <Input
          label={title}
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(undefined);
          }}
          placeholder={placeholder}
          keyboardType={keyboardType}
          autoCapitalize="none"
          error={error}
          leftIcon={leftIcon}
        />
        {needsOtp && (
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginTop: spacing.sm, lineHeight: 18 }}
          >
            {t('profile.otpNotice', {
              defaultValue: "For your security, we'll send a code to confirm this change.",
            })}
          </Text>
        )}
      </Card>
    );
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={title} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {renderField()}

        <Button
          label={
            saving
              ? t('common.please_wait', { defaultValue: 'Saving…' })
              : needsOtp
              ? t('common.continue', { defaultValue: 'Continue' })
              : t('common.save', { defaultValue: 'Save' })
          }
          onPress={handleSave}
          disabled={!canSave}
          loading={saving}
          size="lg"
        />
      </ScrollView>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── Avatar picker sheet ──────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={avatarPickerOpen}
        statusBarTranslucent
        transparent
        animationType="slide"
        onRequestClose={() => setAvatarPickerOpen(false)}
      >
        <Pressable
          onPress={() => setAvatarPickerOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xl,
              paddingHorizontal: spacing.lg,
            }}
          >
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderStrong,
                alignSelf: 'center',
                marginBottom: spacing.lg,
              }}
            />
            <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
              {t('profile.avatar.title', { defaultValue: 'Profile photo' })}
            </Text>

            <PickerOption
              icon="camera"
              label={t('common.take_selfie', { defaultValue: 'Take a selfie' })}
              onPress={takeSelfie}
            />
            <PickerOption
              icon="image"
              label={t('common.choose_from_gallery', { defaultValue: 'Choose from gallery' })}
              onPress={pickFromGallery}
            />
            {avatarUri && (
              <PickerOption
                icon="trash-2"
                label={t('common.remove', { defaultValue: 'Remove photo' })}
                onPress={removeAvatar}
                destructive
              />
            )}

            <Button
              label={t('common.cancel', { defaultValue: 'Cancel' })}
              variant="ghost"
              onPress={() => setAvatarPickerOpen(false)}
              style={{ marginTop: spacing.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── Gender picker sheet ──────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={genderPickerOpen}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setGenderPickerOpen(false)}
      >
        <Pressable
          onPress={() => setGenderPickerOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xl,
              paddingHorizontal: spacing.lg,
            }}
          >
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderStrong,
                alignSelf: 'center',
                marginBottom: spacing.lg,
              }}
            />
            <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
              {t('profile.fields.gender', { defaultValue: 'Gender' })}
            </Text>

            {GENDERS.map((g) => {
              const selected = value === g;
              return (
                <TouchableOpacity
                  key={g}
                  onPress={() => {
                    setValue(g ?? '');
                    setGenderPickerOpen(false);
                  }}
                  activeOpacity={0.75}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: spacing.md,
                    gap: spacing.md,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      borderWidth: 2,
                      borderColor: selected ? colors.primary : colors.borderStrong,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {selected && (
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: colors.primary,
                        }}
                      />
                    )}
                  </View>
                  <Text variant="body" style={{ flex: 1 }}>
                    {g}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <Button
              label={t('common.cancel', { defaultValue: 'Cancel' })}
              variant="ghost"
              onPress={() => setGenderPickerOpen(false)}
              style={{ marginTop: spacing.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── DOB picker (CalendarPicker) ──────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={dobPickerOpen}
        statusBarTranslucent
        transparent
        animationType="slide"
        onRequestClose={() => setDobPickerOpen(false)}
      >
        <Pressable
          onPress={() => setDobPickerOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xl,
              paddingHorizontal: spacing.md,
            }}
          >
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderStrong,
                alignSelf: 'center',
                marginBottom: spacing.md,
              }}
            />
            <Text variant="h3" align="center" style={{ marginBottom: spacing.md }}>
              {t('profile.fields.dob', { defaultValue: 'Date of birth' })}
            </Text>

            <DobCalendar
              initial={value}
              onCancel={() => setDobPickerOpen(false)}
              onConfirm={(iso) => {
                setValue(iso);
                setDobPickerOpen(false);
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

// ── PickerOption row ─────────────────────────────────────────────
const PickerOption: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}> = ({ icon, label, onPress, destructive }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        backgroundColor: destructive ? `${colors.danger}10` : colors.surfaceMuted,
        marginBottom: spacing.sm,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: destructive ? `${colors.danger}20` : `${colors.primary}14`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather
          name={icon}
          size={16}
          color={destructive ? colors.danger : colors.primary}
        />
      </View>
      <Text
        variant="body"
        style={{ flex: 1, fontWeight: '500', color: destructive ? colors.danger : colors.textPrimary }}
      >
        {label}
      </Text>
      <Feather name="chevron-right" size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

// ── DOB calendar picker (thin wrapper around CalendarPicker) ─────
const DobCalendar: React.FC<{
  initial: string;
  onCancel: () => void;
  onConfirm: (iso: string) => void;
}> = ({ initial, onCancel, onConfirm }) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  const parsed = parseIsoDate(initial);
  const today = new Date();

  const [year, setYear] = useState(parsed?.getFullYear() ?? today.getFullYear() - 25);
  const [month, setMonth] = useState(parsed?.getMonth() ?? today.getMonth());
  const [day, setDay] = useState<number | null>(parsed?.getDate() ?? null);

  const confirm = () => {
    if (day == null) return;
    onConfirm(toIsoDate(new Date(year, month, day)));
  };

  return (
    <View>
      <CalendarPicker
        month={month}
        year={year}
        selectedDay={day}
        onChangeMonth={(m, y) => {
          setMonth(m);
          setYear(y);
        }}
        onSelectDay={(d) => setDay(d)}
        monthNames={MONTHS}
        weekdayShort={WEEKDAYS.map((w) => w[0])}
        weekdayFull={WEEKDAYS}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Button label="Cancel" variant="outline" onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Confirm" onPress={confirm} disabled={day == null} />
        </View>
      </View>
    </View>
  );
};