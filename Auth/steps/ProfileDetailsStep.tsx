// Customer/src/components/Auth/steps/ProfileDetailsStep.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Pressable,
  TextInput,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import {
  getAllCountries,
  getStatesByCountryId,
  getCitiesByStateId,
} from 'react-native-country-state-city';

import { Text, Button, Input, Screen } from '@ui';
import { useTheme } from '@theme';
import { HeaderWithStep } from './_shared';
import CountryPicker from '../CountryPicker';

import DatePickerModal from './DatePickerModal';
import DropdownSheet from './DropdownSheet';
import AddressHelperModal from './AddressHelperModal';
import { AuthStackParamList } from '../AuthNavigator';
import { AppDispatch } from '../../Customer/src/state/store';
import { RootState } from '../../Customer/src/state/slices/rootReducer';
import { Country } from '../../Customer/src/domain/models/country';
import { COUNTRIES } from '../../Customer/src/domain/constants/countries';
import { Client } from '../../Customer/src/lib/api/client';
import { PROFILE } from '../../Customer/src/lib/api/endpoints';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setUser } from '../../Customer/src/state/slices/userSlice';
import { getProfile } from '../../Customer/src/state/actions/profile/getProfile';
import { processSuccess } from '../../Customer/src/lib/feedback/processSuccess';
import { processError } from '../../Customer/src/lib/feedback/processError';
import { KEYS } from '../../Customer/src/lib/storage';
import { useAppTranslation } from '../../Customer/src/i18n';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ProfileDetails'>;
type Route = RouteProp<AuthStackParamList, 'ProfileDetails'>;

interface PackageState {
  id: number;
  name: string;
}
interface PackageCity {
  id: number;
  name: string;
}

interface Props {
  onComplete: () => void;
}

type Gender = 'Male' | 'Female' | 'Other';

const ProfileDetailsStep: React.FC<Props> = ({ onComplete }) => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const { unAuthenticated } = useSelector((s: RootState) => s.data);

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
    if (!firstName.trim())
      e.firstName = t('profile_edit.validation.first_name_required', {
        defaultValue: 'First name is required',
      });
    if (!lastName.trim())
      e.lastName = t('profile_edit.validation.last_name_required', {
        defaultValue: 'Last name is required',
      });
    if (!phone.trim())
      e.phone = t('profile_edit.validation.phone_required', {
        defaultValue: 'Phone number is required',
      });
    else if (phone.trim().length < 7)
      e.phone = t('profile_edit.validation.phone_invalid', {
        defaultValue: 'Enter a valid phone number',
      });
    if (!province)
      e.province = t('profile_edit.validation.province_required', {
        defaultValue: 'Province / State is required',
      });
    if (!city)
      e.city = t('profile_edit.validation.city_required', {
        defaultValue: 'City / Town is required',
      });
    if (!address.trim())
      e.address = t('profile_edit.validation.address_required', {
        defaultValue: 'Address is required',
      });
    if (!postalCode.trim())
      e.postalCode = t('profile_edit.validation.postal_code_required', {
        defaultValue: 'Postal code is required',
      });
    return e;
  }, [firstName, lastName, phone, province, city, address, postalCode, t]);

  const isValid = Object.keys(errors).length === 0;

  const getError = (field: string) => {
    if (!submitted && !touched[field]) return undefined;
    return errors[field];
  };
  const touch = (field: string) =>
    setTouched(prev => ({ ...prev, [field]: true }));
  const getBorderColor = (field: string) =>
    getError(field) ? '#EF4444' : colors.border;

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

  const genderLabel = (g: Gender) => {
    if (g === 'Male')
      return t('profile_edit.gender_male', { defaultValue: 'Male' });
    if (g === 'Female')
      return t('profile_edit.gender_female', { defaultValue: 'Female' });
    return t('profile_edit.gender_other', { defaultValue: 'Other' });
  };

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

    const signup = route.params?.signupData ?? {};

    const formData = new FormData();
    formData.append('first_name', firstName.trim());
    formData.append('last_name', lastName.trim());
    formData.append('other_name', otherName.trim() || '');
    formData.append('email', signup.email);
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

    if (signup.photoUri) {
      const filename = signup.photoUri.split('/').pop() ?? 'avatar.jpg';
      const ext = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() ?? 'jpg';
      formData.append('avatar', {
        uri:
          Platform.OS === 'android'
            ? signup.photoUri
            : signup.photoUri.replace('file://', ''),
        name: filename,
        type: `image/${ext}`,
      } as any);
    }

    setSaving(true);
    try {
      const res = await Client<{ user: any }>({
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
      onComplete();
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

        <View>
          <Input
            label={t('profile_edit.first_name_label', {
              defaultValue: 'First name',
            })}
            placeholder={t('profile_edit.first_name_placeholder', {
              defaultValue: 'Enter your first name',
            })}
            leftIcon="user"
            value={firstName}
            onChangeText={setFirstName}
            onBlur={() => touch('firstName')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('firstName') }}
          />
          {getError('firstName') && (
            <Text
              style={{
                color: '#EF4444',
                fontSize: 12,
                marginTop: -spacing.sm,
                marginBottom: spacing.md,
                marginLeft: 4,
              }}
            >
              {getError('firstName')}
            </Text>
          )}
        </View>

        <Input
          label={t('profile_edit.middle_name_label', {
            defaultValue: 'Middle name (optional)',
          })}
          placeholder={t('profile_edit.middle_name_placeholder', {
            defaultValue: 'Enter your middle name',
          })}
          leftIcon="user"
          value={otherName}
          onChangeText={setOtherName}
          containerStyle={{ marginBottom: spacing.md }}
        />

        <View>
          <Input
            label={t('profile_edit.last_name_label', {
              defaultValue: 'Last name',
            })}
            placeholder={t('profile_edit.last_name_placeholder', {
              defaultValue: 'Enter your last name',
            })}
            leftIcon="user"
            value={lastName}
            onChangeText={setLastName}
            onBlur={() => touch('lastName')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('lastName') }}
          />
          {getError('lastName') && (
            <Text
              style={{
                color: '#EF4444',
                fontSize: 12,
                marginTop: -spacing.sm,
                marginBottom: spacing.md,
                marginLeft: 4,
              }}
            >
              {getError('lastName')}
            </Text>
          )}
        </View>

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.phone_label', { defaultValue: 'Phone number' })}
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
            <Text
              variant="body"
              color="textPrimary"
              style={{ fontWeight: '500' }}
            >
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
            placeholder={t('profile_edit.phone_placeholder', {
              defaultValue: 'Enter your phone number',
            })}
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            onBlur={() => touch('phone')}
            style={{ flex: 1, fontSize: 16, color: colors.textPrimary }}
          />
        </View>
        {getError('phone') && (
          <Text
            style={{
              color: '#EF4444',
              fontSize: 12,
              marginBottom: spacing.md,
              marginLeft: 4,
            }}
          >
            {getError('phone')}
          </Text>
        )}

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.province_label', {
            defaultValue: 'Province / State',
          })}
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
          <Feather name="home" size={18} color={colors.primary} />
          <Text
            variant="body"
            color={province ? 'textPrimary' : 'textMuted'}
            style={{ flex: 1, marginLeft: spacing.sm }}
            numberOfLines={1}
          >
            {province ||
              t('profile_edit.province_placeholder', {
                defaultValue: 'Select province / state',
              })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('province') && (
          <Text
            style={{
              color: '#EF4444',
              fontSize: 12,
              marginBottom: spacing.md,
              marginLeft: 4,
            }}
          >
            {getError('province')}
          </Text>
        )}

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.city_label', { defaultValue: 'City / Town' })}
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
            {city ||
              t('profile_edit.city_placeholder', {
                defaultValue: 'Select a city or town',
              })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {getError('city') && (
          <Text
            style={{
              color: '#EF4444',
              fontSize: 12,
              marginBottom: spacing.md,
              marginLeft: 4,
            }}
          >
            {getError('city')}
          </Text>
        )}

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.address_label', { defaultValue: 'Address' })}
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
            {address ||
              t('profile_edit.address_placeholder', {
                defaultValue: 'Enter your address',
              })}
          </Text>
        </Pressable>
        {getError('address') && (
          <Text
            style={{
              color: '#EF4444',
              fontSize: 12,
              marginBottom: spacing.md,
              marginLeft: 4,
            }}
          >
            {getError('address')}
          </Text>
        )}

        <View>
          <Input
            label={t('profile_edit.postal_label', {
              defaultValue: 'Postal code',
            })}
            placeholder={t('profile_edit.postal_placeholder', {
              defaultValue: 'Enter your postal code',
            })}
            leftIcon="hash"
            autoCapitalize="characters"
            value={postalCode}
            onChangeText={setPostalCode}
            onBlur={() => touch('postalCode')}
            containerStyle={{ marginBottom: spacing.md }}
            style={{ borderColor: getBorderColor('postalCode') }}
          />
          {getError('postalCode') && (
            <Text
              style={{
                color: '#EF4444',
                fontSize: 12,
                marginTop: -spacing.sm,
                marginBottom: spacing.md,
                marginLeft: 4,
              }}
            >
              {getError('postalCode')}
            </Text>
          )}
        </View>

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.gender_label', { defaultValue: 'Gender' })}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            marginBottom: spacing.md,
          }}
        >
          {(['Male', 'Female', 'Other'] as Gender[]).map(g => {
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
                <Text
                  variant="body"
                  color={active ? 'primary' : 'textSecondary'}
                >
                  {genderLabel(g)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text
          variant="label"
          color="textPrimary"
          style={{ marginBottom: spacing.xs, fontWeight: '600' }}
        >
          {t('profile_edit.dob_label', { defaultValue: 'Date of Birth' })}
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
            {dob
              ? dob.toLocaleDateString()
              : t('profile_edit.dob_placeholder', {
                  defaultValue: 'Select your date of birth',
                })}
          </Text>
          <Feather name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>

        <Button
          label={
            saving
              ? t('profile_edit.saving', { defaultValue: 'Saving…' })
              : t('profile_edit.complete_signup', {
                  defaultValue: 'Complete Signup',
                })
          }
          onPress={submit}
          size="lg"
          disabled={(submitted && !isValid) || saving}
          loading={saving}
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
        title={t('profile_edit.province_label', {
          defaultValue: 'Province / State',
        })}
        options={states.map(s => ({ value: s.name, label: s.name }))}
        selected={province}
        onSelect={handleProvinceChange}
        onClose={() => setProvincePickerVisible(false)}
        searchable
        searchPlaceholder={t('profile_edit.search_province', {
          defaultValue: 'Search state or province…',
        })}
        emptyText={t('profile_edit.no_states_match', {
          defaultValue: 'No states match your search',
        })}
      />
      <DropdownSheet
        visible={cityPickerVisible}
        title={t('profile_edit.city_label', { defaultValue: 'City / Town' })}
        options={cities.map(c => ({ value: c.name, label: c.name }))}
        selected={city}
        onSelect={setCity}
        onClose={() => setCityPickerVisible(false)}
        searchable
        searchPlaceholder={t('profile_edit.search_city', {
          defaultValue: 'Search city or town…',
        })}
        emptyText={t('profile_edit.no_cities_match', {
          defaultValue: 'No cities match your search',
        })}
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