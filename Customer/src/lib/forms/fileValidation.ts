// Customer/src/lib/forms/fileValidation.ts
export const FILE_LIMITS = {
  AVATAR_BYTES: 5 * 1024 * 1024,
  DOCUMENT_BYTES: 9 * 1024 * 1024,
  CHAT_IMAGE_BYTES: 9 * 1024 * 1024,
  CONTACT_BYTES: 2 * 1024 * 1024,
} as const;

export const AVATAR_MIME = ['jpg', 'jpeg', 'png', 'gif'];
export const CONTACT_MIME = ['jpg', 'jpeg', 'png', 'gif', 'pdf'];

export const getExtension = (name: string): string => {
  const m = /\.([^.\/]+)$/.exec(name ?? '');
  return m ? m[1].toLowerCase() : '';
};

export interface FileCheckResult {
  valid: boolean;
  error?: string;
}

const checkSize = (
  bytes: number | undefined,
  max: number,
  labelMB: number,
): FileCheckResult => {
  if (!bytes || bytes <= 0) return { valid: true }; // backend will validate
  return bytes > max
    ? { valid: false, error: `File must be under ${labelMB} MB.` }
    : { valid: true };
};

const checkExtension = (
  name: string,
  allowed: string[],
): FileCheckResult => {
  const ext = getExtension(name);
  if (!ext) return { valid: true };
  return allowed.includes(ext)
    ? { valid: true }
    : { valid: false, error: `Allowed: ${allowed.join(', ').toUpperCase()}` };
};

export const checkAvatar = (
  file: { uri?: string; fileName?: string; name?: string; fileSize?: number; size?: number },
): FileCheckResult => {
  const size = file?.fileSize ?? file?.size;
  const name = file?.fileName ?? file?.name ?? file?.uri ?? '';
  const sizeRes = checkSize(size, FILE_LIMITS.AVATAR_BYTES, 5);
  if (!sizeRes.valid) return sizeRes;
  return checkExtension(name, AVATAR_MIME);
};

export const checkChatImage = (asset: {
  fileSize?: number;
  size?: number;
}): FileCheckResult =>
  checkSize(asset?.fileSize ?? asset?.size, FILE_LIMITS.CHAT_IMAGE_BYTES, 9);

export const checkContact = (doc: {
  name?: string;
  size?: number;
}): FileCheckResult => {
  const sizeRes = checkSize(doc?.size, FILE_LIMITS.CONTACT_BYTES, 2);
  if (!sizeRes.valid) return sizeRes;
  return checkExtension(doc?.name ?? '', CONTACT_MIME);
};