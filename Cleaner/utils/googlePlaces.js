// Cleaner/utils/googlePlaces.js
import axios from 'axios';
import googleLocation from '../../googleLocation.json';

const API_KEY = googleLocation.APIkey;

/**
 * The 13 Canadian provinces & territories, keyed to the two-letter code
 * Google Places returns in `address_components` (`short_name` for
 * `administrative_area_level_1`).
 *
 * `id` is the short code (BC, ON, …) because `AddressAutocomplete` maps
 * `details.address_components` → `addressData.province = component.short_name`.
 */
export const CANADIAN_PROVINCES = [
  { id: 'AB', name: 'Alberta' },
  { id: 'BC', name: 'British Columbia' },
  { id: 'MB', name: 'Manitoba' },
  { id: 'NB', name: 'New Brunswick' },
  { id: 'NL', name: 'Newfoundland and Labrador' },
  { id: 'NS', name: 'Nova Scotia' },
  { id: 'NT', name: 'Northwest Territories' },
  { id: 'NU', name: 'Nunavut' },
  { id: 'ON', name: 'Ontario' },
  { id: 'PE', name: 'Prince Edward Island' },
  { id: 'QC', name: 'Quebec' },
  { id: 'SK', name: 'Saskatchewan' },
  { id: 'YT', name: 'Yukon' },
];

/**
 * Validate a postal code by asking Google Geocoding.
 * Returns { isValid, formatted, error, address? }.
 *   - isValid: whether Google found a matching Canadian postal code
 *   - formatted: the canonical "A1A 1A1" form Google returns
 *
 * A failed API call (offline, quota) returns isValid:false with an `error`
 * of '' so callers fall back to their own local validation.
 */
export const validatePostalCodeWithGoogle = async (postalCode, countryCode = 'CA') => {
  if (!postalCode || !postalCode.trim()) {
    return { isValid: false, formatted: '', error: 'Postal code is required' };
  }
  const cleaned = postalCode.replace(/\s+/g, '');
  const cc = String(countryCode).toUpperCase();

  try {
    const { data } = await axios.get(
      'https://maps.googleapis.com/maps/api/geocode/json',
      {
        params: {
          components: `postal_code:${cleaned}|country:${cc}`,
          key: API_KEY,
        },
        timeout: 8000,
      },
    );

    if (data?.status === 'OK' && data.results?.length) {
      const first = data.results[0];
      const postalComponent = first.address_components?.find(c =>
        c.types?.includes('postal_code'),
      );
      const formatted = postalComponent?.long_name ?? cleaned.toUpperCase();
      return { isValid: true, formatted, error: '', address: first.formatted_address };
    }
    if (data?.status === 'ZERO_RESULTS') {
      return {
        isValid: false,
        formatted: '',
        error: 'Please enter a valid Canadian postal code',
      };
    }
    // API-level failure (OVER_QUERY_LIMIT, REQUEST_DENIED, etc.) → let the
    // caller's local validation stand.
    return { isValid: false, formatted: '', error: '' };
  } catch {
    return { isValid: false, formatted: '', error: '' };
  }
};