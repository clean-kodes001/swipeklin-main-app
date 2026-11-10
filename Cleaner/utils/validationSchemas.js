// Cleaner/utils/validationSchemas.js
import * as Yup from 'yup';

export const _emailSchema = Yup.object().shape({
  email: Yup.string()
    .required('Email is required')
    .email('Enter a valid email'),
});

export const _loginSchema = Yup.object().shape({
  username: Yup.string()
    .required('Email is required')
    .email('Enter a valid email'),
  password: Yup.string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

export const _createPasswordSchema = Yup.object().shape({
  password: Yup.string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
  password_confirmation: Yup.string()
    .required('Confirm Password is required')
    .oneOf([Yup.ref('password'), null], 'Passwords must match'),
});

export const _enterPasswordSchema = Yup.object().shape({
  password: Yup.string().required('Password is required'),
});

export const _step3Schema = Yup.object().shape({
  first_name: Yup.string().required('First name is required'),
  last_name: Yup.string().required('Last name is required'),
  phone: Yup.string()
    .required('Phone is required')
    .min(7, 'Enter a valid phone number'),
  dob: Yup.string().required('Date of birth is required'),
  gender: Yup.mixed().test(
    'gender-required',
    'Please select a gender',
    v => !!v && (typeof v === 'object' ? v.id !== undefined : !!v),
  ),
  country: Yup.mixed().test(
    'country-required',
    'Please select a country',
    v => !!v && (typeof v === 'object' ? v.id !== undefined : !!v),
  ),
  state: Yup.mixed().test(
    'state-required',
    'Please select a province/state',
    v => !!v && (typeof v === 'object' ? v.id !== undefined : !!v),
  ),
  city: Yup.mixed().test(
    'city-required',
    'Please select a city',
    v => !!v && (typeof v === 'object' ? v.id !== undefined : !!v),
  ),
  address: Yup.string().required('Address is required'),
  postal_code: Yup.string().required('Postal code is required'),
  distance: Yup.string().required('Distance is required'),
});

export const _step4Schema = Yup.object().shape({
  driver_license_front: Yup.mixed().required('Required'),
  driver_license_back: Yup.mixed().required('Required'),
  valid_id_front: Yup.mixed().required('Required'),
  valid_id_back: Yup.mixed().required('Required'),
  cleanerInsurance: Yup.mixed().required('Required'),
  backgroundCheck: Yup.mixed().required('Required'),
  vulnurability: Yup.mixed().required('Required'),
});

export const _supportSchema = Yup.object().shape({
  first_name: Yup.string().required('First name is required'),
  last_name: Yup.string().required('Last name is required'),
  dob: Yup.string().required('Date of birth is required'),
  gender: Yup.mixed().test(
    'gender-required',
    'Please select a gender',
    v => !!v && v.id !== undefined,
  ),
  document: Yup.mixed().required('Please attach a valid ID'),
});

export const _accountSchema = Yup.object().shape({
  account_holder_name: Yup.string().required('Account name is required'),
  account_number: Yup.string()
    .required('Account number is required')
    .matches(/^\d{5,20}$/, 'Account number must be 5-20 digits'),
  transit_code: Yup.string()
    .required('Transit code is required')
    .matches(/^\d{5}$/, 'Transit code must be 5 digits'),
  institution_number: Yup.string()
    .required('Institution number is required')
    .matches(/^\d{3}$/, 'Institution number must be 3 digits'),
});