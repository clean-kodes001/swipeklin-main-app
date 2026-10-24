// src/components/Profile/EditProfileScreen.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Input, Screen, AppBar, Avatar } from '../../ui';
import { mockUser } from '../../domain/mocks/mockUser';
import { setUser } from '../../state/slices/userSlice';
import { isEmail, isPhone } from '../../lib/validators';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfile'>;

export default function EditProfileScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const existing = useSelector((s: RootState) => s.user.user) ?? mockUser;

  const [first, setFirst] = useState(existing.firstName);
  const [last, setLast] = useState(existing.lastName);
  const [email, setEmail] = useState(existing.email);
  const [phone, setPhone] = useState(existing.phone);
  const [address, setAddress] = useState(existing.address ?? '');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(existing.avatar);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── Dirty tracking ────────────────────────────────────────
  const isDirty = useMemo(
    () =>
      first !== existing.firstName ||
      last !== existing.lastName ||
      email !== existing.email ||
      phone !== existing.phone ||
      (address ?? '') !== (existing.address ?? '') ||
      avatarUri !== existing.avatar,
    [first, last, email, phone, address, avatarUri, existing],
  );

  // ── Validation ────────────────────────────────────────────
  const validate = () => {
    const next: Record<string, string> = {};
    if (!first.trim()) next.first = t('errors.required_field');
    if (!last.trim()) next.last = t('errors.required_field');
    if (!isEmail(email)) next.email = t('errors.email_invalid');
    if (!isPhone(phone)) next.phone = t('errors.phone_invalid');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // ── Save ──────────────────────────────────────────────────
  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      dispatch(
        setUser({
          ...existing,
          firstName: first.trim(),
          lastName: last.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          avatar: avatarUri,
        }),
      );
      Alert.alert('', t('toasts.profile_updated'));
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  // ── Back with dirty guard ─────────────────────────────────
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
      navigation.goBack();
    }
  };

  // ── Photo pickers ─────────────────────────────────────────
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
      setAvatarUri(result.assets[0].uri);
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
      setAvatarUri(result.assets[0].uri);
    }
  };

  const removePhoto = () => {
    Alert.alert(
      'Remove photo?',
      'Your profile will show initials instead.',
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.remove'),
          style: 'destructive',
          onPress: () => setAvatarUri(undefined),
        },
      ],
    );
  };

  const openPickerOptions = () => {
    Alert.alert('Change profile photo', undefined, [
      { text: 'Take photo', onPress: takePhoto },
      { text: 'Choose from library', onPress: pickFromLibrary },
      ...(avatarUri
        ? [{ text: t('common.remove'), style: 'destructive' as const, onPress: removePhoto }]
        : []),
      { text: t('common.cancel'), style: 'cancel' as const },
    ]);
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.edit')}
          onBack={handleBack}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Avatar upload ──────────────────────────────── */}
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
              <Avatar
                name={`${first} ${last}`}
                size={100}
              />
            )}

            {/* Camera badge */}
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

        {/* ── Personal info section ─────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          style={{
            marginTop: spacing.sm,
            marginLeft: spacing.sm,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            fontSize: 11,
          }}
        >
          Personal info
        </Text>

        <Input
          label={t('profile.fields.first_name')}
          value={first}
          onChangeText={setFirst}
          error={errors.first}
        />
        <Input
          label={t('profile.fields.last_name')}
          value={last}
          onChangeText={setLast}
          error={errors.last}
        />
        <Input
          label={t('profile.fields.email')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
        />
        <Input
          label={t('profile.fields.phone')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          error={errors.phone}
        />

        {/* ── Address section ───────────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          style={{
            marginTop: spacing.md,
            marginLeft: spacing.sm,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            fontSize: 11,
          }}
        >
          Address
        </Text>

        <Input
          label={t('profile.fields.address')}
          value={address}
          onChangeText={setAddress}
        />

        {/* ── Save ──────────────────────────────────────── */}
        <Button
          label={saving ? 'Saving…' : t('common.save')}
          onPress={save}
          size="lg"
          disabled={!isDirty || saving}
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
    </Screen>
  );
}