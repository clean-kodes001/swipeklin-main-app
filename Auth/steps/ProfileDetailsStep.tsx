// src/components/Auth/steps/ProfileDetailsStep.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity, Pressable, TextInput, ScrollView, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getAllCountries,
  getStatesByCountryId,
  getCitiesByStateId,
} from 'react-native-country-state-city';

import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Input, Screen } from '../../Customer/src/ui';
import { HeaderWithStep } from './_shared';
import CountryPicker from '../CountryPicker';
import { COUNTRIES, Country } from '../../Customer/src/domain/constants/countries';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

import DatePickerModal from './DatePickerModal';
import DropdownSheet from './DropdownSheet';
import AddressHelperModal from './AddressHelperModal';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ProfileDetails'>;

interface PackageState { id: number; name: string; }
interface PackageCity { id: number; name: string; }

interface Props {
  onComplete: (data: {
    firstName: string;
    otherName: string;
    lastName: string;
    phone: string;
    country: Country;
    province: string;
    city: string;
    address: string;
    postalCode: string;
    gender: string;
    dob: Date | null;
  }) => void;
}

const ProfileDetailsStep: React.FC<Props> = ({ onComplete }) => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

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
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [dob, setDob] = useState<Date | null>(null);

  // Track which fields have been touched/validated to show errors
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const [states, setStates] = useState<PackageState[]>([]);
  const [cities, setCities] = useState<PackageCity[]>([]);

  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [provincePickerVisible, setProvincePickerVisible] = useState(false);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const [addressHelperVisible, setAddressHelperVisible] = useState(false);

  // ── Resolve package country ID ───────────────────────────
  const packageCountryId = useMemo(() => {
    const all = getAllCountries();
    const match = all.find(
      (c: any) => c.name.toLowerCase() === country.name.toLowerCase(),
    );
    return match?.id ?? null;
  }, [country]);

  // ── Load states when country changes ─────────────────────
  useEffect(() => {
    if (!packageCountryId) {
      setStates([]);
      setCities([]);
      return;
    }
    const s = getStatesByCountryId(packageCountryId);
    setStates(s ?? []);
    setCities([]);
  }, [packageCountryId]);

  const selectedState = useMemo(
    () => states.find((s) => s.name === province),
    [states, province],
  );

  // ── Load cities when state changes ───────────────────────
  useEffect(() => {
    if (!selectedState) {
      setCities([]);
      return;
    }
    const c = getCitiesByStateId(selectedState.id);
    setCities(c ?? []);
  }, [selectedState]);

  // ── Validation ───────────────────────────────────────────
  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = 'First name is required';
    if (!lastName.trim()) e.lastName = 'Last name is required';
    if (!phone.trim()) e.phone = 'Phone number is required';
    else if (phone.trim().length < 7) e.phone = 'Enter a valid phone number';
    if (!province) e.province = 'Province / State is required';
    if (!city) e.city = 'City / Town is required';
    if (!address.trim()) e.address = 'Address is required';
    if (!postalCode.trim()) e.postalCode = 'Postal code is required';
    return e;
  }, [firstName, lastName, phone, province, city, address, postalCode]);

  const hasErrors = Object.keys(errors).length > 0;

  const isValid = !hasErrors;

  const getError = (field: string) => {
    if (!submitted && !touched[field]) return undefined;
    return errors[field];
  };

  const touch = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const getBorderColor = (field: string) => {
    const err = getError(field);
    return err ? '#EF4444' : colors.border;
  };

  // ── Handlers ─────────────────────────────────────────────
  const handleCountryChange = (c: Country) => {
    setCountry(c);
    setProvince('');
    setProvinceId(null);
    setCity('');
  };

  const handleProvinceChange = (name: string) => {
    const found = states.find((s) => s.name === name);
    setProvince(name);
    setProvinceId(found?.id ?? null);
    setCity('');
  };

  const submit = () => {
    setSubmitted(true);
    if (!isValid) return;

    if (onComplete) {
      onComplete({
        firstName: firstName.trim(),
        otherName: otherName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        country,
        province,
        city,
        address: address.trim(),
        postalCode: postalCode.trim(),
        gender,
        dob,
      });
    }
  };

  const ProvinceIcon = province ? 'check' : 'map';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen padded scroll keyboardAvoiding>
        <HeaderWithStep onBack={() => navigation.goBack()} active={3} />
        
        <Text variant="h1" style={{ marginBottom: spacing.xs }}>
          Tell us about you
        </Text>
        <Text variant="body" color="textSecondary" style={{ marginBottom: spacing.lg }}>
          This helps us personalize your experience.
        </Text>

        {/* Names */}
        <View>
          <Input
            label="First name"
            placeholder="Enter your first name"
            leftIcon="user"
            value={firstName}
            onChangeText={setFirstName}
            onBlur={() => touch('firstName')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('firstName') }}
          />
          {getError('firstName') && (
            <Text style={{ color: '#EF4444', fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md, marginLeft: 4 }}>
              {getError('firstName')}
            </Text>
          )}
        </View>

        <Input
          label="Middle name (optional)"
          placeholder="Enter your middle name"
          leftIcon="user"
          value={otherName}
          onChangeText={setOtherName}
          containerStyle={{ marginBottom: spacing.md }}
        />

        <View>
          <Input
            label="Last name"
            placeholder="Enter your last name"
            leftIcon="user"
            value={lastName}
            onChangeText={setLastName}
            onBlur={() => touch('lastName')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('lastName') }}
          />
          {getError('lastName') && (
            <Text style={{ color: '#EF4444', fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md, marginLeft: 4 }}>
              {getError('lastName')}
            </Text>
          )}
        </View>

        {/* Phone */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          Phone number
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 56,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: getBorderColor('phone'),
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            marginBottom: spacing.xs,
          }}
        >
          <TouchableOpacity
            onPress={() => setCountryPickerVisible(true)}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Text style={{ fontSize: 18, marginRight: spacing.xs }}>
              {country.flag}
            </Text>
            <Text variant="body" color="textPrimary" style={{ fontWeight: '500' }}>
              {country.dial}
            </Text>
            <Feather
              name="chevron-down"
              size={16}
              color={colors.textMuted}
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>
          <View
            style={{
              width: 1,
              height: 24,
              backgroundColor: colors.border,
              marginHorizontal: spacing.md,
            }}
          />
          <TextInput
            placeholder="Enter your phone number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            onBlur={() => touch('phone')}
            style={{ flex: 1, fontSize: 16, color: colors.textPrimary }}
          />
        </View>
        {getError('phone') && (
          <Text style={{ color: '#EF4444', fontSize: 12, marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('phone')}
          </Text>
        )}

        {/* Province / State */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          Province / State
        </Text>
        <Pressable
          onPress={() => {
            if (states.length === 0) return;
            setProvincePickerVisible(true);
            touch('province');
          }}
          style={{
            height: 56,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: getBorderColor('province'),
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: spacing.xs,
            opacity: states.length === 0 ? 0.5 : 1,
          }}
        >
          <Feather name={province ? 'home' : 'home'} size={18} color={colors.primary} />
          <Text
            variant="body"
            color={province ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={1}
          >
            {province || 'Select province / state'}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('province') && (
          <Text style={{ color: '#EF4444', fontSize: 12, marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('province')}
          </Text>
        )}

        {/* City / Town */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          City / Town
        </Text>
        <Pressable
          onPress={() => {
            if (cities.length === 0) return;
            setCityPickerVisible(true);
            touch('city');
          }}
          style={{
            height: 56,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: getBorderColor('city'),
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: spacing.xs,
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
            {city || 'Select a city or town'}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('city') && (
          <Text style={{ color: '#EF4444', fontSize: 12, marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('city')}
          </Text>
        )}

        {/* Address */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          Address
        </Text>
        <Pressable
          onPress={() => {
            setAddressHelperVisible(true);
            touch('address');
          }}
          style={{
            minHeight: 56,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: getBorderColor('address'),
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 2,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: spacing.xs,
          }}
        >
          <Feather name="map" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={address ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={2}
          >
            {address || 'Enter your address'}
          </Text>
        </Pressable>
        {getError('address') && (
          <Text style={{ color: '#EF4444', fontSize: 12, marginBottom: spacing.md, marginLeft: 4 }}>
            {getError('address')}
          </Text>
        )}

        {/* Postal code */}
        <View>
          <Input
            label="Postal code"
            placeholder="Enter your postal code"
            leftIcon="hash"
            autoCapitalize="characters"
            value={postalCode}
            onChangeText={setPostalCode}
            onBlur={() => touch('postalCode')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('postalCode') }}
          />
          {getError('postalCode') && (
            <Text style={{ color: '#EF4444', fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md, marginLeft: 4 }}>
              {getError('postalCode')}
            </Text>
          )}
        </View>

        {/* Gender */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          Gender
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            marginBottom: spacing.md,
          }}
        >
          {(['Male', 'Female', 'Other'] as const).map((g) => {
            const active = gender === g;
            return (
              <TouchableOpacity
                key={g}
                onPress={() => setGender(g)}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active
                    ? colors.primarySoft ?? `${colors.primary}12`
                    : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }} 
              >
                <Text variant="body" color={active ? 'primary' : 'textSecondary'}>
                  {g}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* DOB */}
        <Text variant="label" color="textPrimary" style={{ marginBottom: spacing.xs, fontWeight: '600' }}>
          Date of Birth
        </Text>
        <Pressable
          onPress={() => setDobPickerVisible(true)}
          style={{
            height: 56,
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
            {dob ? dob.toLocaleDateString() : 'Select your date of birth'}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>

        {/* Submit Button */}
        <Button
          label="Complete Signup"
          onPress={submit}
          size="lg"
          disabled={submitted && !isValid}
          style={{ marginTop: spacing.md, marginBottom: Math.max(insets.bottom, spacing.xl) }}
        />
      </Screen>

      {/* ── Pickers ────────────────────────────────────── */}
      <CountryPicker
        visible={countryPickerVisible}
        onClose={() => setCountryPickerVisible(false)}
        onSelect={handleCountryChange}
      />
      <DropdownSheet
        visible={provincePickerVisible}
        title="Province / State"
        options={states.map((s) => ({ value: s.name, label: s.name }))}
        selected={province}
        onSelect={handleProvinceChange}
        onClose={() => setProvincePickerVisible(false)}
        bottomInset={insets.bottom}
        searchable
        searchPlaceholder="Search state or province…"
        emptyText="No states match your search"
      />
      <DropdownSheet
        visible={cityPickerVisible}
        title="City / Town"
        options={cities.map((c) => ({ value: c.name, label: c.name }))}
        selected={city}
        onSelect={setCity}
        onClose={() => setCityPickerVisible(false)}
        bottomInset={insets.bottom}
        searchable
        searchPlaceholder="Search city or town…"
        emptyText="No cities match your search"
      />
      <DatePickerModal
        visible={dobPickerVisible}
        value={dob}
        onClose={() => setDobPickerVisible(false)}
        onConfirm={(d) => {
          setDob(d);
          setDobPickerVisible(false);
        }}
        maximumDate={new Date()}
        minimumDate={new Date(1900, 0, 1)}
        title="Date of Birth"
      />
      <AddressHelperModal
        visible={addressHelperVisible}
        initial={address}
        countryCode={country.code}
        onClose={() => setAddressHelperVisible(false)}
        onConfirm={(fullAddress) => {
          setAddress(fullAddress);
          setAddressHelperVisible(false);
        }}
      />
    </View>
  );
};

export default ProfileDetailsStep;