// Customer/src/lib/places/GooglePlaces.ts
// Single client for Google's Places + Geocoding APIs.
// Exports everything callers need:
//   - autocompletePlaces()  → Places Autocomplete (address suggestions)
//   - fetchPlaceDetails()   → Places Details (lat/lng for a picked place_id)
//   - reverseGeocodePlace() → Geocoding API, latlng → address
//   - forwardGeocodeAddress() → Geocoding API, address → lat/lng
//   - resolveAddressText()  → pick first prediction's details, fall back to geocode
//
// All calls hit the REST endpoints directly (no SDK), so this works on RN
// with the existing API key.

const GOOGLE_API_KEY = 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0';

const GEOCODE_BASE = 'https://maps.googleapis.com/maps/api/geocode/json';
const PLACES_AUTOCOMPLETE_BASE =
  'https://maps.googleapis.com/maps/api/place/autocomplete/json';
const PLACES_DETAILS_BASE =
  'https://maps.googleapis.com/maps/api/place/details/json';

export interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text?: string;
    secondary_text?: string;
  };
}

export interface PlaceDetails {
  place_id?: string;
  /** Normalised "<street_number> <route> [#unit], <city>, <province_short> <postal_code>". */
  formatted_address: string;
  /** Normalised "<number> <route> [#unit]" when available. */
  street?: string | null;
  lat?: number | null;
  lng?: number | null;
  postal_code?: string | null;
  city?: string | null;
  province?: string | null;
  province_short?: string | null;
  country?: string | null;
  country_code?: string | null;
}

const findComponent = (
  components: any[] | undefined,
  type: string,
  useShort = false,
): string | null => {
  if (!Array.isArray(components)) return null;
  const match = components.find(c =>
    Array.isArray(c?.types) && c.types.includes(type),
  );
  if (!match) return null;
  return useShort ? match.short_name ?? null : match.long_name ?? null;
};

/**
 * Extracts "street" line from Google's address_components:
 *   "<street_number> <route>[ #subpremise]"
 * Falls back to just the route if the number is missing (common for rural
 * addresses, some condos).
 */
const buildStreetLine = (comps: any[] | undefined): string | null => {
  const route = findComponent(comps, 'route');
  const streetNumber = findComponent(comps, 'street_number');
  const subpremise = findComponent(comps, 'subpremise');

  const base =
    route && streetNumber
      ? `${streetNumber} ${route}`
      : route ?? streetNumber ?? null;

  if (!base) return null;
  return subpremise ? `${base} #${subpremise}` : base;
};

/**
 * Builds a deterministic, always-the-same-order address string from
 * Google's address_components. Order is:
 *
 *   "<street>, <city>, <province_short> <postal_code>"
 *
 * Fallbacks are progressive so we never lose information:
 *   - no street:      "<city>, <province_short> <postal_code>"
 *   - no city:        "<province_short> <postal_code>"
 *   - no postal:      "<…>, <province_short>"
 *   - nothing useful: raw Google formatted_address
 */
const buildFormattedAddress = (
  comps: any[] | undefined,
  fallback: string | undefined,
): string => {
  const street = buildStreetLine(comps);
  const city =
    findComponent(comps, 'locality') ??
    findComponent(comps, 'postal_town') ??
    findComponent(comps, 'administrative_area_level_3') ??
    findComponent(comps, 'administrative_area_level_2');
  const provinceShort = findComponent(comps, 'administrative_area_level_1', true);
  const postal = findComponent(comps, 'postal_code');

  const cityProvince = [city, provinceShort].filter(Boolean).join(', ');
  const tail = [cityProvince, postal].filter(Boolean).join(' ');

  const line = [street, tail].filter(Boolean).join(', ').trim();
  if (line) return line;
  return (fallback ?? '').trim();
};

const mapGeocodeResult = (result: any): PlaceDetails | null => {
  if (!result) return null;
  const comps = result.address_components;
  return {
    place_id: result.place_id,
    // Always use our normalised layout — Google's default order varies
    // between urban/rural, and sometimes drops the street entirely.
    formatted_address: buildFormattedAddress(comps, result.formatted_address),
    street: buildStreetLine(comps),
    lat: result.geometry?.location?.lat ?? null,
    lng: result.geometry?.location?.lng ?? null,
    postal_code: findComponent(comps, 'postal_code'),
    city:
      findComponent(comps, 'locality') ??
      findComponent(comps, 'postal_town') ??
      findComponent(comps, 'administrative_area_level_3') ??
      findComponent(comps, 'administrative_area_level_2'),
    province: findComponent(comps, 'administrative_area_level_1'),
    province_short: findComponent(comps, 'administrative_area_level_1', true),
    country: findComponent(comps, 'country'),
    country_code: findComponent(comps, 'country', true),
  };
};

const fetchJson = async (url: string): Promise<any> => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google API ${res.status}`);
  }
  return res.json();
};

/** Strips the trailing ", Canada" / ", USA" that autocomplete returns. */
const stripCountry = (s: string): string =>
  s.replace(/,\s*(Canada|USA|United States|United States of America)$/i, '').trim();

// ─────────────────────────────────────────────────────────────
// Geocoding — reverse (lat,lng → address)
// ─────────────────────────────────────────────────────────────
export const reverseGeocodePlace = async (
  lat: number,
  lng: number,
): Promise<PlaceDetails | null> => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const url =
    `${GEOCODE_BASE}?latlng=${lat},${lng}` +
    `&key=${GOOGLE_API_KEY}` +
    `&language=en` +
    `&region=ca`;
  const json = await fetchJson(url);
  if (json.status !== 'OK' || !Array.isArray(json.results) || !json.results.length) {
    if (__DEV__) {
      console.warn('[reverseGeocodePlace] non-OK', json.status, json.error_message);
    }
    return null;
  }
  // Google returns results sorted by precision; the first is the best.
  return mapGeocodeResult(json.results[0]);
};

// ─────────────────────────────────────────────────────────────
// Geocoding — forward (address → lat,lng)
// ─────────────────────────────────────────────────────────────
export const forwardGeocodeAddress = async (
  address: string,
): Promise<PlaceDetails | null> => {
  const trimmed = String(address ?? '').trim();
  if (!trimmed) return null;
  const url =
    `${GEOCODE_BASE}?address=${encodeURIComponent(trimmed)}` +
    `&key=${GOOGLE_API_KEY}` +
    `&language=en` +
    `&region=ca`;
  const json = await fetchJson(url);
  if (json.status !== 'OK' || !Array.isArray(json.results) || !json.results.length) {
    if (__DEV__) {
      console.warn(
        '[forwardGeocodeAddress] non-OK',
        json.status,
        json.error_message,
      );
    }
    return null;
  }
  return mapGeocodeResult(json.results[0]);
};

// ─────────────────────────────────────────────────────────────
// Places Autocomplete (address suggestions)
// ─────────────────────────────────────────────────────────────
export const autocompletePlaces = async (
  input: string,
  countryCode = 'ca',
): Promise<PlacePrediction[]> => {
  const trimmed = String(input ?? '').trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    input: trimmed,
    key: GOOGLE_API_KEY,
    language: 'en',
    types: 'address',
    components: `country:${countryCode.toLowerCase()}`,
  });
  const json = await fetchJson(`${PLACES_AUTOCOMPLETE_BASE}?${params.toString()}`);
  if (json.status !== 'OK' || !Array.isArray(json.predictions)) {
    if (__DEV__) {
      console.warn(
        '[autocompletePlaces] non-OK',
        json.status,
        json.error_message,
      );
    }
    return [];
  }

  // Normalise the dropdown descriptions so the "..., Canada" suffix and any
  // inconsistent casing is stripped. The resolved address comes from
  // fetchPlaceDetails → mapGeocodeResult, which is already normalised.
  return (json.predictions as PlacePrediction[]).map(p => ({
    ...p,
    description: stripCountry(p.description ?? ''),
    structured_formatting: p.structured_formatting
      ? {
          main_text: p.structured_formatting.main_text,
          secondary_text: p.structured_formatting.secondary_text
            ? stripCountry(p.structured_formatting.secondary_text)
            : p.structured_formatting.secondary_text,
        }
      : p.structured_formatting,
  }));
};

// ─────────────────────────────────────────────────────────────
// Places Details (full record for a picked place_id)
// ─────────────────────────────────────────────────────────────
export const fetchPlaceDetails = async (
  placeId: string,
): Promise<PlaceDetails | null> => {
  if (!placeId) return null;
  const params = new URLSearchParams({
    place_id: placeId,
    key: GOOGLE_API_KEY,
    language: 'en',
    fields: 'place_id,formatted_address,address_components,geometry',
  });
  const json = await fetchJson(`${PLACES_DETAILS_BASE}?${params.toString()}`);
  if (json.status !== 'OK' || !json.result) {
    if (__DEV__) {
      console.warn(
        '[fetchPlaceDetails] non-OK',
        json.status,
        json.error_message,
      );
    }
    return null;
  }
  return mapGeocodeResult(json.result);
};

// ─────────────────────────────────────────────────────────────
// Convenience: resolve a typed address in one shot
// (tries Places Autocomplete → Details; falls back to forward Geocode)
// ─────────────────────────────────────────────────────────────
export const resolveAddressText = async (
  text: string,
): Promise<PlaceDetails | null> => {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return null;

  // Prefer Places (better structured result, includes postal_code)
  try {
    const preds = await autocompletePlaces(trimmed, 'ca');
    if (preds.length > 0) {
      const det = await fetchPlaceDetails(preds[0].place_id);
      if (det?.formatted_address) return det;
    }
  } catch (err) {
    if (__DEV__) console.warn('[resolveAddressText] places failed', err);
  }

  // Fallback to Geocoding
  try {
    return await forwardGeocodeAddress(trimmed);
  } catch (err) {
    if (__DEV__) console.warn('[resolveAddressText] geocode failed', err);
    return null;
  }
};