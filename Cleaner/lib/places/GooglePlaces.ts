// Cleaner/lib/places/GooglePlaces.ts
import axios from 'axios';
import googleLocation from '../../../googleLocation.json';

const API_KEY = googleLocation.APIkey;

/**
 * A single Google Places autocomplete prediction. Shape matches the fields
 * the AddressHelperModal UI renders.
 */
export interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text: string;
    secondary_text?: string;
  };
}

export interface PlaceDetails {
  formatted_address: string;
  address_components?: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
  geometry?: {
    location: { lat: number; lng: number };
  };
}

/**
 * Autocomplete predictions for a user's partial address.
 * `countryCode` is a lowercase ISO 3166-1 alpha-2 (e.g. 'ca').
 */
export const autocompletePlaces = async (
  query: string,
  countryCode = 'ca',
): Promise<PlacePrediction[]> => {
  if (!query || query.trim().length < 2) return [];

  try {
    const { data } = await axios.get(
      'https://maps.googleapis.com/maps/api/place/autocomplete/json',
      {
        params: {
          input: query.trim(),
          key: API_KEY,
          language: 'en',
          components: `country:${countryCode}`,
          types: 'address',
        },
        timeout: 8000,
      },
    );

    if (data?.status !== 'OK' || !Array.isArray(data.predictions)) {
      return [];
    }

    return data.predictions.map((p: any) => ({
      place_id: p.place_id,
      description: p.description,
      structured_formatting: p.structured_formatting
        ? {
            main_text: p.structured_formatting.main_text,
            secondary_text: p.structured_formatting.secondary_text,
          }
        : undefined,
    }));
  } catch {
    return [];
  }
};

/**
 * Full place details for a specific place_id. Used when a suggestion is
 * picked so we can extract the canonical formatted address (and lat/lng).
 */
export const fetchPlaceDetails = async (
  placeId: string,
): Promise<PlaceDetails | null> => {
  if (!placeId) return null;

  try {
    const { data } = await axios.get(
      'https://maps.googleapis.com/maps/api/place/details/json',
      {
        params: {
          place_id: placeId,
          key: API_KEY,
          language: 'en',
          fields: 'formatted_address,address_components,geometry',
        },
        timeout: 8000,
      },
    );

    if (data?.status !== 'OK' || !data.result) return null;

    return {
      formatted_address: data.result.formatted_address ?? '',
      address_components: data.result.address_components ?? [],
      geometry: data.result.geometry
        ? {
            location: {
              lat: data.result.geometry.location.lat,
              lng: data.result.geometry.location.lng,
            },
          }
        : undefined,
    };
  } catch {
    return null;
  }
};