// Cleaner/screens/Profile/EditProfileInfomation.tsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Screen, Text, Head} from '../../ui';
import {useTheme} from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';
import Select from '../../components/Inputs/Select';
import DatePicker from '../../components/Inputs/DatePicker';
import AddressAutocomplete from '../../components/Inputs/AddressAutocomplete';
import SearchSelect from '../../components/Inputs/SearchSelect';
import {formatDateOnly} from '../../utils/dateOnly';
import {uploadUserProfile} from '../../store/actions/profile/uploadUserProfile';
import {validatePostalCode} from '../../utils/validatePostalCode';
import {validatePhoneNumber} from '../../utils/validatePhone';
import {CANADIAN_PROVINCES} from '../../utils/googlePlaces';
import {showToast} from '../../utils/showToast';

// ── Theme palette — always returns usable colors ──────────────────────
const usePalette = () => {
  const {theme} = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    background: c.background ?? (isDark ? '#0E1020' : '#F5F6F8'),
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    divider: c.divider ?? (isDark ? '#232739' : '#ECECF1'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    warning: c.warning ?? (isDark ? '#F5B83D' : '#B7791F'),
  };
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+\.[A-Za-z]{3,}$/;
const EMPTY_ARRAY: any[] = [];
const SAVE_BAR_HEIGHT = 48 + 13 + 12; // button + top pad + bottom pad
const EMPTY_LOOKUPS = {
  gender: EMPTY_ARRAY,
  cities: EMPTY_ARRAY,
  states: EMPTY_ARRAY,
  countries: EMPTY_ARRAY,
};

// PAGE_CONFIG now resolves copy from i18n at call time.
const getPageConfig = (t: (k: string, o?: any) => string) => ({
  name: {
    icon: 'user',
    heading: t('editProfile.name_heading', {defaultValue: 'Your name'}),
    description: t('editProfile.name_description', {
      defaultValue: 'Your legal name as it appears on your records.',
    }),
  },
  distance: {
    icon: 'navigation',
    heading: t('editProfile.distance_heading', {
      defaultValue: 'Service radius',
    }),
    description: t('editProfile.distance_description', {
      defaultValue:
        'Choose how far you are willing to travel for cleaning jobs.',
    }),
  },
  phone: {
    icon: 'phone',
    heading: t('editProfile.phone_heading', {defaultValue: 'Phone number'}),
    description: t('editProfile.phone_description', {
      defaultValue: 'Keep your contact number up to date.',
    }),
  },
  email: {
    icon: 'mail',
    heading: t('editProfile.email_heading', {defaultValue: 'Email address'}),
    description: t('editProfile.email_description', {
      defaultValue: 'Use an email address you can access.',
    }),
  },
  gender: {
    icon: 'users',
    heading: t('editProfile.gender_heading', {defaultValue: 'Gender'}),
    description: t('editProfile.gender_description', {
      defaultValue:
        'Manage the gender information associated with your account.',
    }),
  },
  address: {
    icon: 'map-pin',
    heading: t('editProfile.address_heading', {defaultValue: 'Home address'}),
    description: t('editProfile.address_description', {
      defaultValue:
        'Your address helps us determine your service area and available jobs.',
    }),
  },
  dob: {
    icon: 'calendar',
    heading: t('editProfile.dob_heading', {defaultValue: 'Date of birth'}),
    description: t('editProfile.dob_description', {
      defaultValue: 'Your date of birth is part of your account information.',
    }),
  },
});

const addressProvinceConflicts = (address: string, stateName?: string) => {
  if (!address || !stateName) return false;
  const lower = address.toLowerCase();
  const selected = stateName.toLowerCase();
  return CANADIAN_PROVINCES.some((province: any) => {
    const name = province.name.toLowerCase();
    const code = province.id.toLowerCase();
    if (name === selected) return false;
    const shortPattern = new RegExp(`(?:,\\s*|\\s)${code}(?:\\s|,|$)`);
    return lower.includes(name) || shortPattern.test(lower);
  });
};

const buildInitialValues = (user: any, lookups: any) => ({
  first_name: user?.first_name || '',
  last_name: user?.last_name || '',
  other_name: user?.other_name || '',
  email: user?.email || '',
  phone: user?.phone || '',
  dob: formatDateOnly(user?.dob),
  distance:
    user?.distance !== null && user?.distance !== undefined
      ? String(user.distance)
      : '',
  postal_code: user?.postal_code || '',
  address: user?.address || '',
  gender: user?.gender_id
    ? lookups.gender.find((g: any) => Number(g.id) === Number(user.gender_id)) ||
      null
    : null,
  city: user?.city_id
    ? lookups.cities.find((c: any) => Number(c.id) === Number(user.city_id)) ||
      null
    : null,
  state: user?.state_id
    ? lookups.states.find((s: any) => Number(s.id) === Number(user.state_id)) ||
      null
    : null,
  country: user?.country_id
    ? lookups.countries.find(
        (c: any) => Number(c.id) === Number(user.country_id),
      ) || null
    : null,
});

// Helper text row — full width, smaller, aligned under the field.
const HelperText: React.FC<{
  children: React.ReactNode;
  warning?: boolean;
}> = ({children, warning}) => {
  const palette = usePalette();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 7,
        marginTop: 10,
        paddingHorizontal: 2,
      }}>
      <Feather
        name={warning ? 'alert-circle' : 'info'}
        size={13}
        color={warning ? palette.warning : palette.textMuted}
        style={{marginTop: 1.5}}
      />
      <Text
        variant="caption"
        style={{
          flex: 1,
          fontSize: 11.5,
          lineHeight: 17,
          color: palette.textMuted,
        }}>
        {children}
      </Text>
    </View>
  );
};

const EditProfileInfomation: React.FC = () => {
  const {t} = useTranslation();
  const palette = usePalette();

  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<any>();

  const {itemID, title} = route.params || {};

  const unAuthenticatedRaw = useSelector((s: any) => s.data?.unAuthenticated);
  const user = useSelector((s: any) => s.user?.user);
  const unAuthenticated = unAuthenticatedRaw || EMPTY_LOOKUPS;

  const allGenders = unAuthenticated.gender || EMPTY_ARRAY;
  const allCities = unAuthenticated.cities || EMPTY_ARRAY;
  const allStates = unAuthenticated.states || EMPTY_ARRAY;
  const allCountries = unAuthenticated.countries || EMPTY_ARRAY;

  const PAGE_CONFIG = useMemo(() => getPageConfig(t), [t]);
  const page = PAGE_CONFIG[itemID] || {
    icon: 'edit',
    heading: title || t('editProfile.fallback_heading', {defaultValue: 'Edit information'}),
    description: t('editProfile.fallback_description', {
      defaultValue: 'Update the information on your account.',
    }),
  };

  const [formValues, setFormValues] = useState<any>({
    first_name: '',
    last_name: '',
    other_name: '',
    email: '',
    phone: '',
    dob: '',
    distance: '',
    postal_code: '',
    address: '',
    gender: null,
    city: null,
    state: null,
    country: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [postalCodeError, setPostalCodeError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [addressLocked, setAddressLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const initializedUserRef = useRef<string | number | null>(null);
  const userKey = user?.id ?? user?.user_id ?? 'active-user';

  useEffect(() => {
    if (!user) return;
    if (initializedUserRef.current === userKey) return;
    setFormValues(
      buildInitialValues(user, {
        gender: allGenders,
        cities: allCities,
        states: allStates,
        countries: allCountries,
      }),
    );
    initializedUserRef.current = userKey;
  }, [
    userKey,
    !!user,
    allGenders,
    allCities,
    allStates,
    allCountries,
  ]);

  const states = useMemo(() => {
    const selectedCountry = formValues.country?.id ?? user?.country_id;
    if (!selectedCountry) return [];
    return allStates.filter(
      (state: any) => Number(state.country_id) === Number(selectedCountry),
    );
  }, [allStates, formValues.country?.id, user?.country_id]);

  const cities = useMemo(() => {
    const selectedState = formValues.state?.id ?? user?.state_id;
    if (!selectedState) return [];
    return allCities.filter(
      (city: any) => Number(city.state_id) === Number(selectedState),
    );
  }, [allCities, formValues.state?.id, user?.state_id]);

  const genders = useMemo(
    () => [
      ...allGenders,
      {
        id: 0,
        name: t('profile.gender_not_identify', {
          defaultValue: 'Prefer not to say',
        }),
      },
    ],
    [allGenders, t],
  );

  const updateField = useCallback((key: string, value: any) => {
    setFormValues((previous: any) => ({...previous, [key]: value}));
    setErrors(previous => ({...previous, [key]: ''}));
  }, []);

  const hasChanges = useMemo(() => {
    if (!user) return false;
    switch (itemID) {
      case 'name':
        return (
          formValues.first_name !== (user.first_name || '') ||
          formValues.last_name !== (user.last_name || '') ||
          formValues.other_name !== (user.other_name || '')
        );
      case 'distance':
        return String(formValues.distance) !== String(user.distance ?? '');
      case 'phone':
        return formValues.phone !== (user.phone || '');
      case 'email':
        return formValues.email !== (user.email || '');
      case 'gender':
        return Number(formValues.gender?.id) !== Number(user.gender_id);
      case 'address':
        return (
          formValues.address !== (user.address || '') ||
          formValues.postal_code?.replace(/\s+/g, '') !==
            (user.postal_code?.replace(/\s+/g, '') || '') ||
          Number(formValues.city?.id) !== Number(user.city_id) ||
          Number(formValues.state?.id) !== Number(user.state_id) ||
          Number(formValues.country?.id) !== Number(user.country_id)
        );
      default:
        return false;
    }
  }, [formValues, user, itemID]);

  const validateForm = useCallback(() => {
    const nextErrors: Record<string, string> = {};
    switch (itemID) {
      case 'distance':
        if (!formValues.distance?.trim()) {
          nextErrors.distance = t('editProfile.distance_required', {
            defaultValue: 'Distance is required',
          });
        } else if (
          isNaN(Number(formValues.distance)) ||
          Number(formValues.distance) <= 0
        ) {
          nextErrors.distance = t('editProfile.distance_invalid', {
            defaultValue: 'Enter a valid distance',
          });
        }
        break;
      case 'phone':
        if (!formValues.phone?.trim()) {
          nextErrors.phone = t('editProfile.phone_required', {
            defaultValue: 'Phone is required',
          });
        } else if (phoneError) {
          nextErrors.phone = phoneError;
        }
        break;
      case 'email':
        if (!formValues.email?.trim()) {
          nextErrors.email = t('editProfile.email_required', {
            defaultValue: 'Email is required',
          });
        } else if (!EMAIL_REGEX.test(formValues.email)) {
          nextErrors.email = t('editProfile.email_invalid', {
            defaultValue: 'Invalid email',
          });
        }
        break;
      case 'gender':
        if (formValues.gender?.id === undefined) {
          nextErrors.gender = t('editProfile.gender_required', {
            defaultValue: 'Select gender',
          });
        }
        break;
      case 'address':
        if (!formValues.address?.trim()) {
          nextErrors.address = t('editProfile.address_required', {
            defaultValue: 'Address is required',
          });
        } else if (
          addressProvinceConflicts(formValues.address, formValues.state?.name)
        ) {
          nextErrors.address = t('editProfile.address_province_mismatch', {
            defaultValue: 'Address province does not match',
          });
        }
        if (!formValues.state?.id) {
          nextErrors.state = t('editProfile.state_required', {
            defaultValue: 'Select a province/state',
          });
        }
        if (!formValues.city?.id) {
          nextErrors.city = t('editProfile.city_required', {
            defaultValue: 'Select a city',
          });
        }
        if (postalCodeError) {
          nextErrors.postal_code = postalCodeError;
        }
        break;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      scrollRef.current?.scrollTo({y: 0, animated: true});
    }
    return Object.keys(nextErrors).length === 0;
  }, [formValues, itemID, phoneError, postalCodeError, t]);

  const isFormValid = useMemo(() => {
    switch (itemID) {
      case 'distance':
        return (
          !!formValues.distance?.trim() &&
          !isNaN(Number(formValues.distance)) &&
          Number(formValues.distance) > 0
        );
      case 'phone':
        return !!formValues.phone?.trim() && !phoneError;
      case 'email':
        return (
          !!formValues.email?.trim() && EMAIL_REGEX.test(formValues.email)
        );
      case 'gender':
        return formValues.gender?.id !== undefined;
      case 'address':
        return (
          !!formValues.address?.trim() &&
          !!formValues.state?.id &&
          !!formValues.city?.id &&
          !postalCodeError &&
          !addressProvinceConflicts(formValues.address, formValues.state?.name)
        );
      default:
        return true;
    }
  }, [formValues, itemID, phoneError, postalCodeError]);

  const validateCanadianPhone = useCallback(
    (phone: string) => {
      if (!phone?.trim()) {
        setPhoneError('');
        return;
      }
      const countryCode = user?.country_id === 2 ? 'NG' : 'CA';
      const formatted = countryCode === 'CA' ? '1' + phone : phone;
      const result = validatePhoneNumber(formatted, countryCode);
      setPhoneError(result.isValid ? '' : result.error);
    },
    [user?.country_id],
  );

  const validateCanadianPostalCode = useCallback(
    (postal: string) => {
      if (!postal?.trim()) {
        setPostalCodeError('');
        return;
      }
      const result = validatePostalCode(postal, 'CA', true);
      if (result.error) {
        setPostalCodeError(result.error);
      } else {
        if (result.formatted !== postal) {
          updateField('postal_code', result.formatted);
        }
        setPostalCodeError('');
      }
    },
    [updateField],
  );

  const handleAddressSelected = useCallback(
    (addressData: any) => {
      updateField('address', addressData.formatted_address);
      setAddressLocked(true);
      if (addressData.postal_code) {
        updateField('postal_code', addressData.postal_code);
        validateCanadianPostalCode(addressData.postal_code);
      }
      if (addressData.province) {
        const province = CANADIAN_PROVINCES.find(
          (entry: any) =>
            entry.id.toLowerCase() ===
            String(addressData.province).toLowerCase(),
        );
        const matchedState = states.find(
          (state: any) =>
            state.name.toLowerCase() === province?.name?.toLowerCase(),
        );
        if (matchedState) {
          updateField('state', {
            name: matchedState.name,
            id: matchedState.id,
          });
          const stateCities = allCities.filter(
            (city: any) => Number(city.state_id) === Number(matchedState.id),
          );
          const matchedCity = addressData.city
            ? stateCities.find(
                (city: any) =>
                  city.name.toLowerCase() === addressData.city.toLowerCase(),
              )
            : null;
          updateField(
            'city',
            matchedCity
              ? {name: matchedCity.name, id: matchedCity.id}
              : null,
          );
        }
      }
    },
    [updateField, validateCanadianPostalCode, states, allCities],
  );

  const handleStateChange = useCallback(
    (text: string, id: any) => {
      updateField('state', {name: text, id});
      updateField('city', null);
    },
    [updateField],
  );

  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    if (!validateForm()) {
      showToast({type: 0, message: t('common.fix_errors_before_submit')});
      return;
    }
    if (!hasChanges) {
      showToast({
        type: 1,
        message: t('editProfile.no_changes', {
          defaultValue: "You haven't made any changes.",
        }),
      });
      return;
    }

    setIsSubmitting(true);
    const baseData: Record<string, any> = {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      other_name: user?.other_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      dob: user?.dob || '',
      distance: user?.distance ?? '',
      gender_id: user?.gender_id ?? 0,
      address: user?.address || '',
      postal_code: user?.postal_code?.replace(/\s+/g, '') || '',
      country_id: user?.country_id || '',
      state_id: user?.state_id || '',
      city_id: user?.city_id || '',
    };

    switch (itemID) {
      case 'name':
        baseData.first_name = formValues.first_name || '';
        baseData.last_name = formValues.last_name || '';
        baseData.other_name = formValues.other_name || '';
        break;
      case 'distance':
        baseData.distance = formValues.distance || '';
        break;
      case 'phone':
        baseData.phone = formValues.phone || '';
        break;
      case 'email':
        baseData.email = formValues.email || '';
        break;
      case 'gender':
        if (formValues.gender?.id !== undefined) {
          baseData.gender_id = formValues.gender.id;
        }
        break;
      case 'address':
        baseData.address = formValues.address || '';
        baseData.postal_code =
          formValues.postal_code?.replace(/\s+/g, '') || '';
        baseData.country_id =
          formValues.country?.id ?? user?.country_id ?? '';
        baseData.state_id = formValues.state?.id ?? user?.state_id ?? '';
        baseData.city_id = formValues.city?.id ?? user?.city_id ?? '';
        break;
    }

    const formData = new FormData();
    Object.entries(baseData).forEach(([key, value]) => {
      formData.append(key, value ?? '');
    });

    dispatch(
      uploadUserProfile({
        data: formData,
        navigation,
        secureUpdate: true,
        securedData: formValues,
      }),
    ).finally(() => setIsSubmitting(false));
  }, [
    formValues,
    user,
    itemID,
    hasChanges,
    validateForm,
    dispatch,
    navigation,
    t,
  ]);

  const canSave = hasChanges && isFormValid && !isSubmitting;
  const showSaveBar = !['name', 'dob'].includes(itemID);
  const bottomPad = showSaveBar
    ? Math.max(insets.bottom, 12) + SAVE_BAR_HEIGHT + 24
    : Math.max(insets.bottom, 12) + 24;

  // Foreground colors for the two save-bar states.
  const saveFg = canSave ? palette.textInverse : palette.textMuted;
  const saveBg = canSave ? palette.primary : palette.surfaceMuted;

  return (
    <Screen edges={['top']} padded={false}>
      <View style={{paddingHorizontal: 18, backgroundColor: palette.background}}>
        <Head pageTitle={title} type={2} navigation={navigation} />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: bottomPad,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {/* Page heading — compacted */}
        <View style={{marginBottom: 22}}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: palette.surfaceTint,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}>
            <Feather name={page.icon} size={17} color={palette.primary} />
          </View>

          <Text
            variant="h3"
            weight="semibold"
            style={{fontSize: 20, lineHeight: 26, color: palette.textPrimary}}>
            {page.heading}
          </Text>

          <Text
            variant="bodySmall"
            style={{
              marginTop: 6,
              lineHeight: 19,
              fontSize: 12.5,
              color: palette.textMuted,
            }}>
            {page.description}
          </Text>
        </View>

        {/* ── NAME ──────────────────────────────────────────────── */}
        {itemID === 'name' && (
          <>
            <TextInputField
              disabled
              value={formValues.first_name}
              onChangeText={(text: string) => updateField('first_name', text)}
              placeholder={t('profile.placeholder_first_name')}
              label={t('profile.label_first_name')}
            />
            <TextInputField
              disabled
              value={formValues.other_name}
              onChangeText={(text: string) => updateField('other_name', text)}
              placeholder={t('profile.placeholder_other_name')}
              label={t('profile.label_other_name')}
            />
            <TextInputField
              disabled
              value={formValues.last_name}
              onChangeText={(text: string) => updateField('last_name', text)}
              placeholder={t('profile.placeholder_last_name')}
              label={t('profile.label_last_name')}
            />
            <HelperText>
              {t('editProfile.name_helper', {
                defaultValue:
                  'Name changes require identity verification. Contact support if you need to update your legal name.',
              })}
            </HelperText>
          </>
        )}

        {/* ── DISTANCE ──────────────────────────────────────────── */}
        {itemID === 'distance' && (
          <>
            <TextInputField
              value={formValues.distance}
              onChangeText={(text: string) => updateField('distance', text)}
              placeholder={t('profile.placeholder_km')}
              keyboardType="numeric"
              postFix="km"
              label={t('profile.label_distance_proximity')}
              error={errors.distance}
            />
            <HelperText>
              {t('editProfile.distance_helper', {
                defaultValue:
                  'Choose a distance you can comfortably travel for cleaning jobs.',
              })}
            </HelperText>
          </>
        )}

        {/* ── PHONE ─────────────────────────────────────────────── */}
        {itemID === 'phone' && (
          <>
            <TextInputField
              verified
              value={formValues.phone}
              onChangeText={(text: string) => {
                updateField('phone', text);
                validateCanadianPhone(text);
              }}
              error={phoneError || errors.phone}
              defaultCode={
                user?.country_id === 2
                  ? 'NG'
                  : user?.country_id === 1
                  ? 'CA'
                  : null
              }
              onChangeCountry={({callingCode, cca2}: any) => {
                if (cca2 === 'CA') {
                  updateField('country', {id: 1, name: 'Canada'});
                  updateField('state', null);
                  updateField('city', null);
                  updateField('countryCode', cca2);
                  updateField('callingCode', callingCode[0]);
                }
              }}
              type="phone"
              keyboardType="numeric"
              placeholder=""
              label={t('profile.label_phone_number')}
            />
            <HelperText>
              {t('editProfile.phone_helper', {
                defaultValue:
                  'You may need to verify your new number before the update is completed.',
              })}
            </HelperText>
          </>
        )}

        {/* ── EMAIL ─────────────────────────────────────────────── */}
        {itemID === 'email' && (
          <>
            <TextInputField
              verified
              value={formValues.email}
              onChangeText={(text: string) => updateField('email', text)}
              placeholder={t('profile.placeholder_email')}
              label={t('login.email_label')}
              keyboardType="email-address"
              error={errors.email}
            />
            <HelperText>
              {t('editProfile.email_helper', {
                defaultValue:
                  'Use an email address you can access. Verification may be required.',
              })}
            </HelperText>
          </>
        )}

        {/* ── ADDRESS ───────────────────────────────────────────── */}
        {itemID === 'address' && (
          <>
            <TextInputField
              label={t('profile.label_address')}
              value={formValues.address}
              onChangeText={(text: string) => {
                updateField('address', text);
                if (!text?.trim()) setAddressLocked(false);
              }}
              placeholder={t('profile.placeholder_search_address')}
              error={errors.address}
            />
            {addressLocked ? (
              <TouchableOpacity
                onPress={() => {
                  setAddressLocked(false);
                  updateField('address', '');
                }}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                  alignSelf: 'flex-start',
                  marginTop: 10,
                  paddingVertical: 4,
                }}>
                <Feather name="edit-2" size={13} color={palette.primary} />
                <Text
                  variant="caption"
                  weight="medium"
                  style={{color: palette.primary}}>
                  {t('editProfile.change_address', {
                    defaultValue: 'Change address',
                  })}
                </Text>
              </TouchableOpacity>
            ) : null}

            <Select
              disabled
              value={formValues.country}
              onValueChange={(text: string, id: any) =>
                updateField('country', {name: text, id})
              }
              label={t('profile.label_country')}
              list={allCountries.filter((country: any) => country.id !== 2)}
              error={errors.country}
            />

            <View style={{flexDirection: 'row', gap: 12}}>
              <View style={{flex: 1}}>
                <SearchSelect
                  value={formValues.state}
                  disabled={!states.length || !formValues.country}
                  onValueChange={handleStateChange}
                  label={
                    formValues.country?.id === 1
                      ? t('profile.label_province')
                      : t('profile.label_state')
                  }
                  list={states}
                  error={errors.state}
                />
              </View>
              <View style={{flex: 1}}>
                <SearchSelect
                  value={formValues.city}
                  disabled={
                    !cities.length || !formValues.state || !formValues.country
                  }
                  onValueChange={(text: string, id: any) =>
                    updateField('city', {name: text, id})
                  }
                  label={t('profile.label_city_town_village')}
                  list={cities}
                  error={errors.city}
                />
              </View>
            </View>

            <TextInputField
              value={formValues.postal_code}
              onChangeText={(text: string) => {
                updateField('postal_code', text);
                validateCanadianPostalCode(text);
              }}
              placeholder={t('profile.placeholder_postal_code')}
              label={t('profile.label_postal_code')}
              autoCapitalize="characters"
              error={postalCodeError || errors.postal_code}
            />

            <HelperText>
              {t('editProfile.address_helper', {
                defaultValue:
                  'These details help determine which cleaning requests are available in your area.',
              })}
            </HelperText>
          </>
        )}

        {/* ── GENDER ────────────────────────────────────────────── */}
        {itemID === 'gender' && (
          <Select
            value={formValues.gender}
            onValueChange={(text: string, id: any) =>
              updateField('gender', {name: text, id})
            }
            label={t('profile.label_gender')}
            list={genders}
            error={errors.gender}
          />
        )}

        {/* ── DOB ───────────────────────────────────────────────── */}
        {itemID === 'dob' && (
          <>
            <DatePicker
              disabled
              fullWidth
              label={t('profile.label_date_of_birth')}
              value={formValues.dob}
              mode="date"
              placeholder={t('profile.placeholder_dob')}
            />
            <HelperText>
              {t('editProfile.dob_helper', {
                defaultValue:
                  'Date of birth changes require identity verification. Contact support for assistance.',
              })}
            </HelperText>
          </>
        )}
      </ScrollView>

      {/* ── Save bar ───────────────────────────────────────────── */}
      {showSaveBar && (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: 20,
            paddingTop: 13,
            paddingBottom: Math.max(insets.bottom, 12),
            backgroundColor: palette.background,
            borderTopWidth: 1,
            borderTopColor: palette.divider,
          }}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 11}}>
            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                navigation.goBack();
              }}
              activeOpacity={0.7}
              style={{
                width: 48,
                height: 48,
                borderRadius: 13,
                backgroundColor: palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Feather name="x" size={19} color={palette.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!canSave}
              activeOpacity={0.85}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 13,
                backgroundColor: saveBg,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 9,
                opacity: isSubmitting ? 0.8 : 1,
              }}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={palette.textInverse} />
              ) : (
                <>
                  <Feather name="check" size={16} color={saveFg} />
                  <Text
                    variant="body"
                    weight="semibold"
                    style={{color: saveFg, fontSize: 14}}>
                    {t('common.update_info', {
                      defaultValue: 'Update information',
                    })}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {!hasChanges ? (
            <Text
              variant="caption"
              style={{
                textAlign: 'center',
                marginTop: 7,
                fontSize: 11,
                color: palette.textMuted,
              }}>
              {t('editProfile.up_to_date', {
                defaultValue: 'Your information is up to date.',
              })}
            </Text>
          ) : null}
        </View> 
      )}
    </Screen>
  );
};

export default EditProfileInfomation;