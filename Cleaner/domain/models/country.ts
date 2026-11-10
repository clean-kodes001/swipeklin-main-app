// Cleaner/domain/models/country.ts
/**
 * Country record used by the CountryPicker + phone-code selector.
 * `dial` is the international dial code (e.g. '+1', '+234') and `flag`
 * is the emoji flag (e.g. '🇨🇦').
 */
export interface Country {
  code: string;
  name: string;
  dial: string;
  flag: string;
  id?: number;
}

export default Country;