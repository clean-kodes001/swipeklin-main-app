// Customer/src/lib/api/endpoints.ts
// Single source of truth for every path we call. Mirrors the old app's apis.js
// plus the new auth endpoints (Google / Apple / OTP), which the backend will
// grow later — the constants are already here so nothing has to move then.

export const API_LOGIN = 'login';
export const API_VERIFY = 'auth/verify-email?userId={:id}&token={:token}';

export const REGISTER = 'register';
export const FORGOTPASSWORD = 'forgot-password';
export const LOGIN = 'login';
export const VERSION_CHECK = 'version-check';
export const UNAUTHENTICATED = 'unauthenticated';
export const AUTHENTICATED = 'authenticated';
export const PROFILE = 'profile';
export const CLEAN = 'clean';        // or 'dashboard/clean' or whatever your backend uses

export const LOGOUT = 'logout';
export const COUNTRY = 'country';
export const SUPPORT = 'support';
export const CHAT = 'chats';
export const CALCULATE_PRICE = 'clean/calculate';
export const REQUEST_CLEANER = 'clean';
export const AMEND_CLEAN = 'clean-amend';
export const HISTORY = 'history';
export const BOOKINGS = 'bookings';
export const CONTACT = 'contact';
export const CONTACT_US = 'contact-us';
export const PAYMENT = 'payments';
export const PAYMENTMETHODS = 'payment-methods';
export const DELETE_PAYMENTMETHOD = 'payment-methods/delete';
export const PAYMENTMETHODS_SETUP = 'payment-methods/setup';
export const APPLY_REFERRAL = 'referral/apply';
export const REFERRAL_STATUS = 'referral/status';
export const REMOVE_REFERRAL = 'referral/remove';
// append to Customer/src/lib/api/endpoints.ts
export const PAYMENT_SHEET_SETUP = 'payment-sheet/setup';
// append to Customer/src/lib/api/endpoints.ts
export const PAYMENTMETHODS_CREATE = 'payment-methods/create';
export const PAYMENTMETHODS_SET_DEFAULT = 'payment-methods/set-default';
// ── New (backend to be added — frontend already wired) ────────────────
export const GOOGLE_AUTH = 'auth/google-auth';          // POST { id_token }
export const APPLE_AUTH = 'auth/apple-auth';            // POST { id_token, email, full_name }
export const SEND_OTP = 'auth/send-otp';                // POST { email }
export const CHANGE_PASSWORD = '/change-p';  // POST { current_password, new_password }
export const DELETE_ACCOUNT = 'account/delete';         // POST { password? }
export const GOOGLE_MAPS_APIKEY = 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0';
