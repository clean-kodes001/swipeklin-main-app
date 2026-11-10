// Cleaner/components/Auth/steps/ProfileDetailsStep.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getAllCountries,
  getStatesByCountryId,
  getCitiesByStateId,
} from 'react-native-country-state-city';

import { Screen, Text, Button, Input } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

import { HeaderWithStep } from './_shared';
import CountryPicker from '../CountryPicker';
import DatePickerModal from './DatePickerModal';
import DropdownSheet from './DropdownSheet';
import AddressHelperModal from './AddressHelperModal';

import { Country } from '../../../domain/models/country';
import { COUNTRIES } from '../../../domain/constants/countries';
import { Client } from '../../../config/client';
import { PROFILE } from '../../../config/apis';
import { setUser } from '../../../store/reducer/userSlice';
import { getProfile } from '../../../store/actions/profile/getProfile';
import { processSuccess } from '../../../lib/feedback/processSuccess';
import { processError } from '../../../lib/feedback/processError';
import { KEYS } from '../../../lib/storage';
import { AppDispatch } from '@/Cleaner/store/store';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'CreatePassword'>;
type Route = RouteProp<AuthStackParamList, 'CreatePassword'>;

interface PackageState { id: number; name: string }
interface PackageCity { id: number; name: string }
type Gender = 'Male' | 'Female' | 'Other';

interface Props { onComplete?: () => void }

const ProfileDetailsStep: React.FC<Props> = ({ onComplete }) => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;

  const { unAuthenticated } = useSelector((s: any) => s.data);

  const [firstName, setFirstName] = useState('');
  const [otherName, setOtherName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<Country>(COUNTRIES[2]);
  const [province, setProvince] = useState('');
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [dob, setDob] = useState<Date | null>(null);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const [states, setStates] = useState<PackageState[]>([]);
  const [cities, setCities] = useState<PackageCity[]>([]);

  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [provincePickerVisible, setProvincePickerVisible] = useState(false);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const [addressHelperVisible, setAddressHelperVisible] = useState(false);

  const packageCountryId = useMemo(() => {
    const all = getAllCountries();
    const match = all.find(
      (c: any) => c.name.toLowerCase() === country.name.toLowerCase(),
    );
    return match?.id ?? null;
  }, [country]);

  useEffect(() => {
    if (!packageCountryId) {
      setStates([]);
      setCities([]);
      return;
    }
    const s = getStatesByCountryId(packageCountryId);
    setStates(s ?? []);
    setCities([]);
    setProvince('');
    setProvinceId(null);
    setCity('');
  }, [packageCountryId]);

  const selectedState = useMemo(
    () => states.find(s => s.name === province),
    [states, province],
  );

  useEffect(() => {
    if (!selectedState) {
      setCities([]);
      return;
    }
    const c = getCitiesByStateId(selectedState.id);
    setCities(c ?? []);
    setCity('');
  }, [selectedState]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = t('validation.required', { defaultValue: 'Required' });
    if (!lastName.trim()) e.lastName = t('validation.required', { defaultValue: 'Required' });
    if (!phone.trim()) e.phone = t('validation.required', { defaultValue: 'Required' });
    else if (phone.trim().length < 7) e.phone = t('validation.phone_invalid', { defaultValue: 'Enter a valid phone number' });
    if (!province) e.province = t('validation.required', { defaultValue: 'Required' });
    if (!city) e.city = t('validation.required', { defaultValue: 'Required' });
    if (!address.trim()) e.address = t('validation.required', { defaultValue: 'Required' });
    if (!postalCode.trim()) e.postalCode = t('validation.required', { defaultValue: 'Required' });
    return e;
  }, [firstName, lastName, phone, province, city, address, postalCode, t]);

  const isValid = Object.keys(errors).length === 0;
  const getError = (f: string) => {
    if (!submitted && !touched[f]) return undefined;
    return errors[f];
  };
  const touch = (f: string) => setTouched(prev => ({ ...prev, [f]: true }));

  const handleCountryChange = (c: Country) => {
    setCountry(c);
    setProvince('');
    setProvinceId(null);
    setCity('');
  };

  const handleProvinceChange = (name: string) => {
    const found = states.find(s => s.name === name);
    setProvince(name);
    setProvinceId(found?.id ?? null);
    setCity('');
  };

  const genderLabel = (g: Gender) =>
    g === 'Male' ? t('profile_edit.gender_male', { defaultValue: 'Male' })
    : g === 'Female' ? t('profile_edit.gender_female', { defaultValue: 'Female' })
    : t('profile_edit.gender_other', { defaultValue: 'Other' });

  const mapGenderId = (g: Gender): number => {
    const list = (unAuthenticated as any)?.gender as
      | Array<{ id: number; name: string }>
      | undefined;
    if (Array.isArray(list)) {
      const found = list.find(x => x.name.toLowerCase() === g.toLowerCase());
      if (found) return found.id;
    }
    return g === 'Male' ? 1 : g === 'Female' ? 2 : 3;
  };

  const submit = async () => {
    setSubmitted(true);
    if (!isValid || saving) return;

    const signup = route.params ?? ({} as any);

    const formData = new FormData();
    formData.append('first_name', firstName.trim());
    formData.append('last_name', lastName.trim());
    formData.append('other_name', otherName.trim() || '');
    formData.append('email', signup.email ?? '');
    formData.append('phone', phone.trim());
    formData.append('dob', dob ? dob.toISOString().slice(0, 10) : '');
    formData.append('postal_code', postalCode.trim().replace(/\s/g, ''));
    formData.append('address', address.trim());
    formData.append('gender_id', String(mapGenderId(gender)));

    if (unAuthenticated?.countries) {
      const matchCountry = unAuthenticated.countries.find(
        (c: any) => c.name?.toLowerCase() === country.name.toLowerCase(),
      );
      if (matchCountry) formData.append('country_id', String(matchCountry.id));
    }
    if (unAuthenticated?.states && province) {
      const matchState = unAuthenticated.states.find(
        (s: any) =>
          s.name?.toLowerCase() === province.toLowerCase() &&
          (!formData.get('country_id') ||
            String(s.country_id) === String(formData.get('country_id'))),
      );
      if (matchState) formData.append('state_id', String(matchState.id));
      else if (provinceId) formData.append('state_id', String(provinceId));
    }
    if (unAuthenticated?.cities && city) {
      const matchCity = unAuthenticated.cities.find(
        (c: any) =>
          c.name?.toLowerCase() === city.toLowerCase() &&
          (!formData.get('state_id') ||
            String(c.state_id) === String(formData.get('state_id'))),
      );
      if (matchCity) formData.append('city_id', String(matchCity.id));
    }

    if ((signup as any).photoUri) {
      const uri = (signup as any).photoUri as string;
      const filename = uri.split('/').pop() ?? 'avatar.jpg';
      const ext = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() ?? 'jpg';
      formData.append('avatar', {
        uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
        name: filename,
        type: `image/${ext}`,
      } as any);
    }

    setSaving(true);
    try {
      const res = await Client({
        method: 'POST',
        path: PROFILE,
        data: formData,
        contentType: 'multipart/form-data',
        processError: false,
      });

      if (res.data?.user) {
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(res.data.user));
        dispatch(setUser(res.data.user));
        dispatch(getProfile() as any);
      }
      processSuccess(
        t('profile_edit.saved', { defaultValue: 'Profile updated successfully' }),
      );
      onComplete?.();
    } catch (err) {
      processError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen padded scroll keyboardAvoiding>
        <HeaderWithStep onBack={() => navigation.goBack()} active={3} />

        <Text variant="h1" style={{ marginBottom: spacing.xs }}>
          {t('profile_edit.title', { defaultValue: 'Tell us about you' })}
        </Text>
        <Text
          variant="body"
          color="textSecondary"
          style={{ marginBottom: spacing.lg }}
        >
          {t('profile_edit.subtitle', {
            defaultValue: 'This helps us personalize your experience.',
          })}
        </Text>

        <Input
          label={t('profile_edit.first_name_label', { defaultValue: 'First name' })}
          placeholder={t('profile_edit.first_name_placeholder', { defaultValue: 'Enter your first name' })}
          leftIcon="user"
          value={firstName}
          onChangeText={setFirstName}
          onBlur={() => touch('firstName')}
          error={getError('firstName')}
        />

        <Input
          label={t('profile_edit.middle_name_label', { defaultValue: 'Middle name (optional)' })}
          placeholder={t('profile_edit.middle_name_placeholder', { defaultValue: 'Enter your middle name' })}
          leftIcon="user"
          value={otherName}
          onChangeText={setOtherName}
        />

        <Input
          label={t('profile_edit.last_name_label', { defaultValue: 'Last name' })}
          placeholder={t('profile_edit.last_name_placeholder', { defaultValue: 'Enter your last name' })}
          leftIcon="user"
          value={lastName}
          onChangeText={setLastName}
          onBlur={() => touch('lastName')}
          error={getError('lastName')}
        />

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.phone_label', { defaultValue: 'Phone number' })}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: getError('phone') ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            marginBottom: getError('phone') ? 4 : spacing.md,
          }}
        >
          <Pressable
            onPress={() => setCountryPickerVisible(true)}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Text style={{ fontSize: 18, marginRight: spacing.xs }}>
              {country.flag}
            </Text>
            <Text variant="body" color="textPrimary" weight="medium">
              {country.dial}
            </Text>
            <Feather name="chevron-down" size={16} color={colors.textMuted} style={{ marginLeft: 4 }} />
          </Pressable>
          <View
            style={{
              width: 1,
              height: 24,
              backgroundColor: colors.border,
              marginHorizontal: spacing.md,
            }}
          />
          <TextInput
            placeholder={t('profile_edit.phone_placeholder', { defaultValue: 'Enter your phone number' })}
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            onBlur={() => touch('phone')}
            style={{ flex: 1, fontSize: 15, fontFamily: theme.fonts.regular, color: colors.textPrimary, paddingVertical: 0 }}
          />
        </View>
        {getError('phone') ? (
          <Text variant="caption" color="danger" style={{ marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('phone')}
          </Text>
        ) : null}

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.province_label', { defaultValue: 'Province / State' })}
        </Text>
        <Pressable
          onPress={() => {
            if (states.length === 0) return;
            setProvincePickerVisible(true);
            touch('province');
          }}
          style={{
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: getError('province') ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: getError('province') ? 4 : spacing.md,
            opacity: states.length === 0 ? 0.5 : 1,
          }}
        >
          <Feather name="home" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={province ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={1}
          >
            {province || t('profile_edit.province_placeholder', { defaultValue: 'Select province / state' })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('province') ? (
          <Text variant="caption" color="danger" style={{ marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('province')}
          </Text>
        ) : null}

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.city_label', { defaultValue: 'City / Town' })}
        </Text>
        <Pressable
          onPress={() => {
            if (cities.length === 0) return;
            setCityPickerVisible(true);
            touch('city');
          }}
          style={{
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: getError('city') ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: getError('city') ? 4 : spacing.md,
            opacity: cities.length === 0 ? 0.5 : 1,
          }}
        >
          <Feather name="map-pin" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={city ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={1}
          >
            {city || t('profile_edit.city_placeholder', { defaultValue: 'Select a city or town' })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('city') ? (
          <Text variant="caption" color="danger" style={{ marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('city')}
          </Text>
        ) : null}

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.address_label', { defaultValue: 'Address' })}
        </Text>
        <Pressable
          onPress={() => {
            setAddressHelperVisible(true);
            touch('address');
          }}
          style={{
            minHeight: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: getError('address') ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 2,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: getError('address') ? 4 : spacing.md,
          }}
        >
          <Feather name="map" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={address ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={2}
          >
            {address || t('profile_edit.address_placeholder', { defaultValue: 'Enter your address' })}
          </Text>
        </Pressable>
        {getError('address') ? (
          <Text variant="caption" color="danger" style={{ marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('address')}
          </Text>
        ) : null}

        <Input
          label={t('profile_edit.postal_label', { defaultValue: 'Postal code' })}
          placeholder={t('profile_edit.postal_placeholder', { defaultValue: 'Enter your postal code' })}
          leftIcon="hash"
          autoCapitalize="characters"
          value={postalCode}
          onChangeText={setPostalCode}
          onBlur={() => touch('postalCode')}
          error={getError('postalCode')}
        />

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.gender_label', { defaultValue: 'Gender' })}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          {(['Male', 'Female', 'Other'] as Gender[]).map(g => {
            const active = gender === g;
            return (
              <Pressable
                key={g}
                onPress={() => setGender(g)}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primarySoft : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="body" color={active ? 'primary' : 'textSecondary'} weight="medium">
                  {genderLabel(g)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {t('profile_edit.dob_label', { defaultValue: 'Date of Birth' })}
        </Text>
        <Pressable
          onPress={() => setDobPickerVisible(true)}
          style={{
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: spacing.lg,
          }}
        >
          <Feather name="calendar" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={dob ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
          >
            {dob ? dob.toLocaleDateString() : t('profile_edit.dob_placeholder', { defaultValue: 'Select your date of birth' })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>

        <Button
          label={
            saving
              ? t('profile_edit.saving', { defaultValue: 'Saving…' })
              : t('profile_edit.complete_signup', { defaultValue: 'Complete Signup' })
          }
          onPress={submit}
          size="lg"
          disabled={(submitted && !isValid) || saving}
          loading={saving}
          fullWidth
          style={{ marginTop: spacing.md, marginBottom: spacing.xl }}
        />
      </Screen>

      <CountryPicker
        visible={countryPickerVisible}
        onClose={() => setCountryPickerVisible(false)}
        onSelect={handleCountryChange}
      />
      <DropdownSheet
        visible={provincePickerVisible}
        title={t('profile_edit.province_label', { defaultValue: 'Province / State' })}
        options={states.map(s => ({ value: s.name, label: s.name }))}
        selected={province}
        onSelect={handleProvinceChange}
        onClose={() => setProvincePickerVisible(false)}
        searchable
      />
      <DropdownSheet
        visible={cityPickerVisible}
        title={t('profile_edit.city_label', { defaultValue: 'City / Town' })}
        options={cities.map(c => ({ value: c.name, label: c.name }))}
        selected={city}
        onSelect={setCity}
        onClose={() => setCityPickerVisible(false)}
        searchable
      />
      <DatePickerModal
        visible={dobPickerVisible}
        value={dob}
        onClose={() => setDobPickerVisible(false)}
        onConfirm={d => {
          setDob(d);
          setDobPickerVisible(false);
        }}
        maximumDate={new Date()}
        minimumDate={new Date(1900, 0, 1)}
        title={t('profile_edit.dob_label', { defaultValue: 'Date of Birth' })}
      />
      <AddressHelperModal
        visible={addressHelperVisible}
        initial={address}
        countryCode={country.code}
        onClose={() => setAddressHelperVisible(false)}
        onConfirm={fullAddress => {
          setAddress(fullAddress);
          setAddressHelperVisible(false);
        }}
      />
    </View>
  );
};

export default ProfileDetailsStep;