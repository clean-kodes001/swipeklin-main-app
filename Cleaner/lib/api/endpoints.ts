// Cleaner/lib/api/endpoints.ts
/**
 * Barrel re-export of every endpoint constant from config/apis. This exists
 * so lib/auth/*.ts can import `{ GOOGLE_AUTH }` from a stable path, while the
 * single source of truth remains config/apis.js.
 */
export * from '../../config/apis';