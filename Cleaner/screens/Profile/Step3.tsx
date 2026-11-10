// Cleaner/screens/Profile/Step3.tsx
import React, { useEffect, useState } from 'react';
import { Alert, LogBox, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';
import * as Yup from 'yup';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import StepsTopbar from '../../components/Onboarding/StepsBar';
import TextInputField from '../../components/Inputs/TextInputField';
import AddressAutocomplete from '../../components/Inputs/AddressAutocomplete';
import Select from '../../components/Inputs/Select';
import SearchSelect from '../../components/Inputs/SearchSelect';
import DatePicker from '../../components/Inputs/DatePicker';
import { formHandler } from '../../utils/formhandler';
import { formatDateOnly } from '../../utils/dateOnly';
import { uploadProfile } from '../../store/actions/profile/uploadProfile';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { _step3Schema } from '../../utils/validationSchemas';
import { logOut } from '../../store/reducer/userSlice';
import { validatePhoneNumber } from '../../utils/validatePhone';
import { CANADIAN_PROVINCES } from '../../utils/googlePlaces';
import { unAuthenticated as fetchUnauthenticated } from '../../store/actions/onboarding/unAuthenticated';

LogBox.ignoreLogs(['VirtualizedLists should never be nested']);

const Step3: React.FC<{ navigation: any; route: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const dispatch = useDispatch<any>();

  const { unAuthenticated } = useSelector((s: any) => s.data);
  const { user, onboardingStatus } = useSelector((s: any) => s.user);

  useEffect(() => {
    if (!unAuthenticated) dispatch(fetchUnauthenticated());
  }, [unAuthenticated, dispatch]);

  const [cities, setCities] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [phoneError, setPhoneError] = useState('');
  const [postalCodeError, setPostalCodeError] = useState('');
  const [prefilledValues, setPrefilledValues] = useState<any>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionTimeout, setSubmissionTimeout] = useState<any>(null);

  const lookupsReady = !!unAuthenticated;

  const onboarding = onboardingStatus?.onboarding_status;
  const isBioDataUpdate =
    onboarding?.bio_data === 1 || onboarding?.bio_data === true;
  const requiredBioFieldsRaw = Array.isArray(onboarding?.required_bio_fields)
    ? onboarding.required_bio_fields
    : [];
  const granularBioUpdate = isBioDataUpdate && requiredBioFieldsRaw.length > 0;

  const bioFieldToFormKey: Record<string, string> = {
    first_name: 'first_name',
    last_name: 'last_name',
    other_name: 'other_name',
    phone: 'phone',
    dob: 'dob',
    address: 'address',
    postal_code: 'postal_code',
    gender_id: 'gender',
    country_id: 'country',
    state_id: 'state',
    city_id: 'city',
    distance: 'distance',
  };

  const requiredBioFormFields = granularBioUpdate
    ? requiredBioFieldsRaw.map((k: string) => bioFieldToFormKey[k]).filter(Boolean)
    : [];

  const isFieldDisabled = (k: string) =>
    granularBioUpdate && !requiredBioFormFields.includes(k);

  const isFieldRequired = (k: string) =>
    granularBioUpdate && requiredBioFormFields.includes(k);

  const isValueEmpty = (k: string) => {
    const v = form.values?.[k];
    if (v == null || v === '') return true;
    if (v instanceof Date) return isNaN(v.getTime());
    if (typeof v === 'object') return !(v.id || v.name);
    return false;
  };

  const fieldError = (k: string, baseError?: string) => {
    const err = baseError !== undefined ? baseError : form.errors?.[k];
    if (err) {
      if (!isValueEmpty(k)) return undefined;
      return err as string;
    }
    if (isFieldRequired(k) && isValueEmpty(k)) {
      return t('validation.required', { defaultValue: 'Required' });
    }
    return undefined;
  };

  const fieldBorderError = (k: string, baseError?: string) =>
    !!fieldError(k, baseError);

  useEffect(() => {
    if (hasSubmitted && onboardingStatus?.onboarding_status) {
      const bioDataStillTrue =
        onboardingStatus?.onboarding_status?.bio_data === 1 ||
        onboardingStatus?.onboarding_status?.bio_data === true;
      const docStillTrue =
        onboardingStatus?.onboarding_status?.document_upload === 1 ||
        onboardingStatus?.onboarding_status?.document_upload === true;

      if (!bioDataStillTrue && hasSubmitted) {
        if (submissionTimeout) {
          clearTimeout(submissionTimeout);
          setSubmissionTimeout(null);
        }
        setHasSubmitted(false);
        if (docStillTrue) navigation.navigate('step4');
        else navigation.navigate('successInfo');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardingStatus?.onboarding_status?.bio_data, hasSubmitted]);

  useEffect(() => {
    if (hasSubmitted) {
      const timer = setTimeout(() => {
        setHasSubmitted(false);
        setSubmissionTimeout(null);
      }, 10000);
      setSubmissionTimeout(timer);
      return () => {
        if (timer) clearTimeout(timer);
      };
    }
  }, [hasSubmitted]);

  const onSubmit = async (values: any) => {
    if (isBioDataUpdate && prefilledValues) {
      const hasChanges = Object.keys(values).some((k) => {
        const cur = values[k];
        const pre = prefilledValues[k];
        if (
          typeof cur === 'object' &&
          cur !== null &&
          typeof pre === 'object' &&
          pre !== null
        ) {
          return cur.id !== pre.id || cur.name !== pre.name;
        }
        return String(cur) !== String(pre);
      });
      if (!hasChanges) {
        const docStillTrue =
          onboardingStatus?.onboarding_status?.document_upload === 1 ||
          onboardingStatus?.onboarding_status?.document_upload === true;
        navigation.navigate(docStillTrue ? 'step4' : 'successInfo');
        return;
      }
    }

    const formData = new FormData();
    const isUpdate = isBioDataUpdate;

    const originalValue = (k: string) => {
      if (!isUpdate) return null;
      if (prefilledValues && prefilledValues[k] !== undefined)
        return prefilledValues[k];
      const userMap: any = {
        first_name: user?.first_name ?? '',
        last_name: user?.last_name ?? '',
        other_name: user?.other_name ?? '',
        phone: user?.phone ?? '',
        dob: formatDateOnly(user?.dob),
        email: user?.email ?? '',
        postal_code: user?.postal_code ?? '',
        address: user?.address ?? '',
        distance: user?.distance ? String(user.distance) : '',
        gender: user?.gender_id
          ? unAuthenticated?.gender?.find((g: any) => g.id === user.gender_id)
          : '',
        city: user?.city_id
          ? unAuthenticated?.cities?.find((c: any) => c.id === user.city_id)
          : '',
        state: user?.state_id
          ? unAuthenticated?.states?.find((s: any) => s.id === user.state_id)
          : '',
        country: user?.country_id
          ? unAuthenticated?.countries?.find((c: any) => c.id === user.country_id)
          : { id: 1, name: 'Canada' },
      };
      return userMap[k];
    };

    const changed = (k: string, cur: any, orig: any) => {
      if (!isUpdate) return true;
      if ((orig == null || orig === '') && cur != null && cur !== '') return true;
      if ((cur == null || cur === '') && orig != null && orig !== '') return true;
      if ((!cur || cur === '') && (!orig || orig === '')) return false;
      if (typeof cur === 'object' && typeof orig === 'object') {
        if (!cur?.id && !orig?.id) return false;
        return (
          (cur?.id ?? null) !== (orig?.id ?? null) ||
          (cur?.name ?? '') !== (orig?.name ?? '')
        );
      }
      return String(cur || '').trim() !== String(orig || '').trim();
    };

    let fieldsAdded = 0;

    const addField = (key: string, cur: any, apiName?: string) => {
      if (changed(key, cur, originalValue(key))) {
        formData.append(apiName ?? key, cur ?? '');
        fieldsAdded++;
      }
    };

    addField('first_name', values.first_name);
    addField('last_name', values.last_name);
    addField('other_name', values.other_name);
    addField('phone', values.phone);
    addField('dob', values.dob);
    if (changed('email', user?.email, originalValue('email'))) {
      formData.append('email', user?.email);
      fieldsAdded++;
    }
    const postal = values.postal_code
      ? String(values.postal_code).replace(/\s+/g, '')
      : '';
    if (changed('postal_code', postal, originalValue('postal_code'))) {
      formData.append('postal_code', postal);
      fieldsAdded++;
    }
    if (changed('gender', values.gender, originalValue('gender'))) {
      formData.append('gender_id', values.gender?.id);
      fieldsAdded++;
    }
    if (changed('address', values.address, originalValue('address'))) {
      formData.append('address', values.address);
      fieldsAdded++;
    }
    if (changed('distance', values.distance, originalValue('distance'))) {
      formData.append('distance', values.distance);
      fieldsAdded++;
    }
    if (changed('country', values.country, originalValue('country'))) {
      formData.append('country_id', values.country?.id);
      fieldsAdded++;
    }
    if (changed('state', values.state, originalValue('state'))) {
      formData.append('state_id', values.state?.id);
      fieldsAdded++;
    }
    if (changed('city', values.city, originalValue('city'))) {
      formData.append('city_id', values.city?.id);
      fieldsAdded++;
    }

    if (isUpdate && fieldsAdded === 0) return;

    if (isUpdate) {
      setHasSubmitted(true);
    }

    try {
      await dispatch(
        uploadProfile({
          nextStage: 'step4',
          navigation,
          data: formData,
          nextPage: 'step4',
          isUpdate,
        }),
      ).unwrap();

      if (!isUpdate) {
        try {
          await dispatch(getOnboardingStatus()).unwrap();
        } catch {
          // Non-fatal — step4 fetches it again on mount.
        }
        navigation.navigate('step4');
      }
    } catch (error) {
      if (isUpdate) {
        setHasSubmitted(false);
        if (submissionTimeout) {
          clearTimeout(submissionTimeout);
          setSubmissionTimeout(null);
        }
      }
    }
  };

  const form = useFormik<any>({
    initialValues: {
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      other_name: user?.other_name ?? '',
      phone: user?.phone ?? '',
      dob: formatDateOnly(user?.dob),
      postal_code: user?.postal_code ?? '',
      address: user?.address ?? '',
      distance: user?.distance ? String(user.distance) : '',
      gender: user?.gender_id
        ? unAuthenticated?.gender?.find((g: any) => g.id === user.gender_id)
        : '',
      city: user?.city_id
        ? unAuthenticated?.cities?.find((c: any) => c.id === user.city_id)
        : '',
      state: user?.state_id
        ? unAuthenticated?.states?.find((s: any) => s.id === user.state_id)
        : '',
      country: user?.country_id
        ? unAuthenticated?.countries?.find((c: any) => c.id === user.country_id)
        : { id: 1, name: 'Canada' },
    },
    validationSchema: _step3Schema,
    onSubmit,
    validateOnChange: false,
    validateOnBlur: false,
    validate: (values) => {
      const errors: any = {};
      try {
        _step3Schema.validateSync(values, { abortEarly: false });
      } catch (err: any) {
        if (err?.inner?.length) {
          err.inner.forEach((e: any) => {
            if (e.path) errors[e.path] = e.message;
          });
        }
      }
      delete errors.postal_code;
      delete errors.city;
      delete errors.state;
      delete errors.country;
      delete errors.gender;
      return errors;
    },
  });

  useEffect(() => {
    const next = { ...form.errors };
    let changed = false;
    Object.keys(next).forEach((k) => {
      if (!next[k]) return;
      const v = form.values[k];
      const isEmpty =
        v == null ||
        v === '' ||
        (typeof v === 'object' && !(v?.id || v?.name));
      if (!isEmpty) {
        delete next[k];
        changed = true;
      }
    });
    if (changed) form.setErrors(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values]);

  const setFieldValueAndClearError = (field: string, value: any) => {
    form.setFieldValue(field, value);
    if (form.errors[field]) {
      const next = { ...form.errors };
      delete next[field];
      form.setErrors(next);
    }
    setTimeout(() => {
      if (form.errors[field]) {
        const next = { ...form.errors };
        delete next[field];
        form.setErrors(next);
      }
    }, 0);
  };

  const setValuesAndClearErrors = (values: any, keys: string[]) => {
    form.setValues(values);
    const next = { ...form.errors };
    let changed = false;
    keys.forEach((k) => {
      if (next[k]) {
        delete next[k];
        changed = true;
      }
    });
    if (changed) form.setErrors(next);

    setTimeout(() => {
      const fresh = { ...form.errors };
      let freshChanged = false;
      keys.forEach((k) => {
        if (fresh[k]) {
          delete fresh[k];
          freshChanged = true;
        }
      });
      if (freshChanged) form.setErrors(fresh);
    }, 0);
  };

  useEffect(() => {
    const loadData = async () => {
      const profileData =
        (onboardingStatus?.onboarding_status?.bio_data === 1 ||
          onboardingStatus?.onboarding_status?.bio_data === true) &&
        onboardingStatus?.profile_data
          ? onboardingStatus.profile_data
          : null;

      const findG = (id: any) =>
        !id
          ? ''
          : unAuthenticated?.gender?.find((g: any) => g.id === id) ??
            unAuthenticated?.gender?.find(
              (g: any) => g.name?.toLowerCase() === String(id).toLowerCase(),
            ) ??
            '';
      const findC = (id: any) =>
        !id ? '' : unAuthenticated?.cities?.find((c: any) => c.id === id) ?? '';
      const findS = (id: any) =>
        !id ? '' : unAuthenticated?.states?.find((s: any) => s.id === id) ?? '';
      const findCo = (id: any) =>
        !id
          ? { id: 1, name: 'Canada' }
          : unAuthenticated?.countries?.find((c: any) => c.id === id) ??
            { id: 1, name: 'Canada' };

      const initialValues = {
        first_name: profileData?.first_name || user?.first_name || '',
        last_name: profileData?.last_name || user?.last_name || '',
        other_name: profileData?.other_name || user?.other_name || '',
        phone: profileData?.phone || user?.phone || '',
        dob: formatDateOnly(profileData?.dob || user?.dob),
        postal_code: profileData?.postal_code || user?.postal_code || '',
        address: profileData?.address || user?.address || '',
        distance: profileData?.distance
          ? String(profileData.distance)
          : user?.distance
          ? String(user.distance)
          : '',
        gender: profileData?.gender_id
          ? findG(profileData.gender_id)
          : user?.gender_id
          ? findG(user.gender_id)
          : '',
        city: profileData?.city_id
          ? findC(profileData.city_id)
          : user?.city_id
          ? findC(user.city_id)
          : '',
        state: profileData?.state_id
          ? findS(profileData.state_id)
          : user?.state_id
          ? findS(user.state_id)
          : '',
        country: profileData?.country_id
          ? findCo(profileData.country_id)
          : user?.country_id
          ? findCo(user.country_id)
          : { id: 1, name: 'Canada' },
      };

      if (isBioDataUpdate && granularBioUpdate) {
        requiredBioFormFields.forEach((k) => {
          initialValues[k as keyof typeof initialValues] = '' as any;
        });
      }

      if (isBioDataUpdate) setPrefilledValues(initialValues);
      form.setValues(initialValues);
      form.setErrors({});
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.first_name, user?.last_name, onboardingStatus, unAuthenticated]);

  useEffect(() => {
    const countryId = form.values.country?.id;
    if (!countryId) {
      if (states.length) setStates([]);
      return;
    }
    const allStates = unAuthenticated?.states ?? [];
    let filtered = allStates.filter(
      (s: any) => s.country_id === Number(countryId),
    );
    if (countryId === 1) {
      const names = new Set(filtered.map((s: any) => s.name.toLowerCase()));
      CANADIAN_PROVINCES.forEach((p: any) => {
        if (!names.has(p.name.toLowerCase())) {
          filtered.push({ id: p.id, name: p.name, country_id: 1 });
        }
      });
    }
    setStates(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values.country?.id, unAuthenticated?.states]);

  useEffect(() => {
    const stateId = form.values.state?.id;
    const allCities = unAuthenticated?.cities ?? [];
    if (stateId && allCities.length) {
      setCities(allCities.filter((c: any) => c.state_id === Number(stateId)) || []);
    }
  }, [form.values.state?.id, unAuthenticated?.cities]);

  const genderBase =
    unAuthenticated?.gender && unAuthenticated.gender.length
      ? unAuthenticated.gender
      : [
          { id: 1, name: t('profile.gender_male', { defaultValue: 'Male' }) },
          { id: 2, name: t('profile.gender_female', { defaultValue: 'Female' }) },
          { id: 3, name: t('profile.gender_other', { defaultValue: 'Other' }) },
        ];
  const _genders = [
    ...genderBase,
    { id: 0, name: t('profile.gender_not_identify') },
  ];

  const validateCanadianPhone = (phone: string) => {
    if (!phone?.trim()) {
      setPhoneError('');
      return;
    }
    const result = validatePhoneNumber('1' + phone, 'CA');
    setPhoneError(result.isValid ? '' : result.error);
  };

  const validateCanadianPostalCode = async (_postal: string) => {
    setPostalCodeError('');
  };

  const handleAddressSelected = (addressData: any) => {
    if (addressData.province) {
      const entry = CANADIAN_PROVINCES.find(
        (p: any) => p.id === addressData.province,
      );
      const matched = states.find(
        (s: any) => s.name.toLowerCase() === entry?.name?.toLowerCase(),
      );
      if (matched) {
        const stateCities =
          unAuthenticated?.cities?.filter(
            (c: any) => c.state_id === Number(matched.id),
          ) || [];
        setCities(stateCities);
        const matchedCity = addressData.city
          ? stateCities.find(
              (c: any) =>
                c.name.toLowerCase() === addressData.city.toLowerCase(),
            )
          : null;
        setValuesAndClearErrors(
          {
            ...form.values,
            address: addressData.formatted_address,
            postal_code: addressData.postal_code ?? form.values.postal_code,
            state: { name: matched.name, id: matched.id },
            city: matchedCity
              ? { name: matchedCity.name, id: matchedCity.id }
              : '',
          },
          ['address', 'postal_code', 'state', 'city'],
        );
        return;
      }
    }
    setValuesAndClearErrors(
      {
        ...form.values,
        address: addressData.formatted_address,
        postal_code: addressData.postal_code ?? form.values.postal_code,
      },
      ['address', 'postal_code'],
    );
  };

  const pickerWrapStyle = { paddingVertical: 2 };

  return (
    <Screen>
      <StepsTopbar />
      <Screen
        padded
        scroll
        keyboardAvoiding
        background="background"
        keyboardShouldPersistTaps="handled"
      >
        {!lookupsReady ? (
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor: colors.surfaceMuted,
              marginBottom: 12,
            }}
          >
            <Text variant="caption" color="textMuted">
              {t('onboarding.loading_options', {
                defaultValue: 'Loading country / state / city options…',
              })}
            </Text>
          </View>
        ) : null}

        <TextInputField
          {...formHandler('first_name', form)}
          onChangeText={(text: string) =>
            setFieldValueAndClearError('first_name', text)
          }
          placeholder={t('profile.placeholder_first_name')}
          label={t('profile.label_first_name')}
          error={fieldError('first_name')}
          borderError={fieldBorderError('first_name')}
          disabled={isFieldDisabled('first_name')}
        />
        <TextInputField
          {...formHandler('other_name', form)}
          onChangeText={(text: string) =>
            setFieldValueAndClearError('other_name', text)
          }
          placeholder={t('profile.placeholder_other_name')}
          label={t('profile.label_other_name')}
          error={fieldError('other_name')}
          borderError={fieldBorderError('other_name')}
          disabled={isFieldDisabled('other_name')}
        />
        <TextInputField
          {...formHandler('last_name', form)}
          onChangeText={(text: string) =>
            setFieldValueAndClearError('last_name', text)
          }
          placeholder={t('profile.placeholder_last_name')}
          label={t('profile.label_last_name')}
          error={fieldError('last_name')}
          borderError={fieldBorderError('last_name')}
          disabled={isFieldDisabled('last_name')}
        />
        <TextInputField
          {...formHandler('phone', form)}
          defaultCode={
            user?.country_id === 2 ? 'NG' : user?.country_id === 1 ? 'CA' : null
          }
          onChangeCountry={({ callingCode, cca2 }: any) => {
            setValuesAndClearErrors(
              {
                ...form.values,
                country: { id: 1, name: 'Canada' },
                state: '',
                city: '',
                countryCode: cca2,
                callingCode: callingCode[0],
              },
              ['country', 'state', 'city'],
            );
          }}
          onChangeText={(text: string) => {
            setFieldValueAndClearError('phone', text);
            validateCanadianPhone(text);
          }}
          error={fieldError('phone', phoneError || form.errors.phone)}
          borderError={fieldBorderError('phone', phoneError || form.errors.phone)}
          type="phone"
          keyboardType="numeric"
          placeholder="Enter phone number"
          label={t('profile.label_phone_number')}
          disabled={isFieldDisabled('phone')}
        />

        <View style={pickerWrapStyle}>
          <Select
            key={`country-${form.values.country?.id ?? 'empty'}`}
            disabled={isFieldDisabled('country') || !lookupsReady}
            {...formHandler('country', form)}
            // Never paint red for this picker.
            error={undefined}
            borderError={false}
            onValueChange={(text, id) => {
              setValuesAndClearErrors(
                {
                  ...form.values,
                  country: { name: text, id },
                  state: '',
                  city: '',
                },
                ['country'],
              );
            }}
            style={{ width: '100%' }}
            label={t('profile.label_country')}
            list={(unAuthenticated?.countries || []).filter(
              (c: any) => c.id !== 2,
            )}
            placeholder={t('profile.placeholder_country', {
              defaultValue: 'Select country',
            })}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[pickerWrapStyle, { flex: 1 }]}>
            <SearchSelect
              key={`state-${form.values.state?.id ?? 'empty'}`}
              {...formHandler('state', form)}
              // Never paint red for this picker.
              error={undefined}
              borderError={false}
              disabled={
                isFieldDisabled('state') ||
                !lookupsReady ||
                states.length < 1 ||
                !form.values.country
              }
              onValueChange={(text, id) => {
                setValuesAndClearErrors(
                  {
                    ...form.values,
                    state: { name: text, id },
                    city: '',
                  },
                  ['state'],
                );
                setCities(
                  (unAuthenticated?.cities || []).filter(
                    (c: any) => c.state_id === Number(id),
                  ),
                );
              }}
              label={
                form.values.country?.id === 1
                  ? t('profile.label_province')
                  : form.values.country?.id === 2
                  ? t('profile.label_state')
                  : t('profile.label_province_state')
              }
              list={states}
              placeholder={
                form.values.country?.id === 1
                  ? t('profile.placeholder_province', {
                      defaultValue: 'Select province',
                    })
                  : t('profile.placeholder_state', {
                      defaultValue: 'Select state',
                    })
              }
            />
          </View>
          <View style={[pickerWrapStyle, { flex: 1 }]}>
            <SearchSelect
              key={`city-${form.values.city?.id ?? 'empty'}`}
              {...formHandler('city', form)}
              // Never paint red for this picker.
              error={undefined}
              borderError={false}
              disabled={
                isFieldDisabled('city') ||
                !lookupsReady ||
                cities.length < 1 ||
                !form.values.state ||
                !form.values.country
              }
              onValueChange={(text, id) =>
                setFieldValueAndClearError('city', { name: text, id })
              }
              label={
                form.values.country?.id === 1
                  ? t('profile.label_hamlet')
                  : t('profile.label_city_town_village')
              }
              list={cities}
              placeholder={
                form.values.country?.id === 1
                  ? t('profile.placeholder_hamlet', {
                      defaultValue: 'Select city',
                    })
                  : t('profile.placeholder_city', {
                      defaultValue: 'Enter city',
                    })
              }
            />
          </View>
        </View>

        {isFieldDisabled('address') ? (
          <TextInputField
            {...formHandler('address', form)}
            placeholder=""
            label={t('profile.label_address')}
            disabled
          />
        ) : (
          <AddressAutocomplete
            label={t('profile.label_address')}
            value={form.values.address}
            onChangeText={(text) => setFieldValueAndClearError('address', text)}
            onAddressSelected={handleAddressSelected}
            error={fieldError('address')}
            placeholder={t('profile.placeholder_search_address')}
          />
        )}

        <View style={pickerWrapStyle}>
          <Select
            key={`gender-${form.values.gender?.id ?? 'empty'}`}
            {...formHandler('gender', form)}
            // Never paint red for this picker.
            error={undefined}
            borderError={false}
            disabled={isFieldDisabled('gender') || !lookupsReady}
            onValueChange={(text, id) =>
              setFieldValueAndClearError('gender', { name: text, id })
            }
            label={t('profile.label_gender')}
            list={_genders}
            placeholder={t('profile.placeholder_gender', {
              defaultValue: 'Select gender',
            })}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[pickerWrapStyle, { flex: 0.7 }]}>
            <DatePicker
              key={`dob-${form.values.dob ?? 'empty'}`}
              fullWidth
              maximumDate={
                new Date(
                  new Date().getFullYear() - 18,
                  new Date().getMonth(),
                  new Date().getDate(),
                )
              }
              label={t('profile.label_date_of_birth')}
              {...formHandler('dob', form)}
              // Never paint red for this picker.
              error={undefined}
              borderError={false}
              onChange={(value: any) => setFieldValueAndClearError('dob', value)}
              mode="date"
              placeholder={t('profile.placeholder_dob')}
              disabled={isFieldDisabled('dob')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextInputField
              {...formHandler('postal_code', form)}
              onChangeText={(text: string) => {
                form.setFieldValue('postal_code', text);
                if (postalCodeError) setPostalCodeError('');
              }}
              placeholder={t('profile.placeholder_postal_code')}
              label={t('profile.label_postal_code')}
              autoCapitalize="characters"
              // Postal code accepted as-is — never paint it red.
              error={undefined}
              borderError={false}
              disabled={isFieldDisabled('postal_code')}
            />
          </View>
        </View>

        <TextInputField
          {...formHandler('distance', form)}
          onChangeText={(text: string) =>
            setFieldValueAndClearError('distance', text)
          }
          placeholder={t('profile.placeholder_km')}
          keyboardType="numeric"
          label={t('profile.label_distance_proximity')}
          error={fieldError('distance')}
          borderError={fieldBorderError('distance')}
          disabled={isFieldDisabled('distance')}
        />

        <Button
          label={t('common.next')}
          onPress={() => form.handleSubmit()}
          loading={form.isSubmitting}
          disabled={form.isSubmitting}
          size="lg"
          fullWidth
          style={{ marginVertical: 16 }}
        />
        <Button
          label={t('common.logout_and_come_back')}
          variant="outline"
          onPress={() => {
            if (form.dirty) {
              Alert.alert(
                t('onboarding.unsaved_changes_title', {
                  defaultValue: 'Unsaved changes',
                }),
                t('onboarding.unsaved_changes_message', {
                  defaultValue:
                    'You have unsaved changes that will be lost if you log out now. Continue?',
                }),
                [
                  { text: t('common.cancel'), style: 'cancel' },
                  {
                    text: t('common.logout'),
                    style: 'destructive',
                    onPress: () => dispatch(logOut()),
                  },
                ],
              );
            } else dispatch(logOut());
          }}
          size="lg"
          fullWidth
          style={{ marginBottom: 16 }}
        />
      </Screen>
    </Screen>
  );
};

export default Step3;