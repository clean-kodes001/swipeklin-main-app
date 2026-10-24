// src/lib/fileValidation.ts
import { showToast } from './showToast';

export const FILE_SIZE_LIMITS = {
  AVATAR: 5 * 1024 * 1024,
  DOCUMENTS: 9 * 1024 * 1024,
  CHAT_IMAGES: 9 * 1024 * 1024,
  CONTACT_DOCUMENTS: 5 * 1024 * 1024,
};

export const ALLOWED_FORMATS = {
  AVATAR: ['jpg', 'jpeg', 'png', 'gif'],
  CONTACT_DOCUMENTS: ['jpg', 'jpeg', 'png', 'gif', 'pdf'],
};

interface FileLike {
  size?: number;
  fileSize?: number;
  length?: number;
  name?: string;
  type?: string;
  uri?: string;
}

const normalizeList = (input: FileLike | FileLike[] | null | undefined): FileLike[] => {
  if (!input) return [];
  return Array.isArray(input) ? input : [input];
};

const error = (title: string, message: string) =>
  showToast({ type: 0, title, message });

export const validateFileSize = (
  file: FileLike | FileLike[] | null,
  maxSizeBytes: number,
  errorMessage: string,
): boolean => {
  for (const item of normalizeList(file)) {
    const size = item.size ?? item.fileSize ?? item.length ?? 0;
    if (size === 0) continue;
    if (size > maxSizeBytes) {
      error('File size error', errorMessage);
      return false;
    }
  }
  return true;
};

export const validateFileFormat = (
  file: FileLike | FileLike[] | null,
  allowed: string[],
): boolean => {
  for (const item of normalizeList(file)) {
    let ext = '';
    if (item.name) {
      const parts = item.name.split('.');
      ext = parts[parts.length - 1]?.toLowerCase() ?? '';
    } else if (item.type) {
      ext = item.type.split('/')[1]?.toLowerCase() ?? '';
    }
    if (!ext || !allowed.includes(ext)) {
      error('Invalid file format', `Only ${allowed.join(', ').toUpperCase()} files are allowed.`);
      return false;
    }
  }
  return true;
};

export const validateOnboardingDocument = (doc: FileLike | FileLike[] | null): boolean =>
  validateFileSize(doc, FILE_SIZE_LIMITS.DOCUMENTS, 'The file must not be more than 9 MB.');

export const validateContactDocument = (doc: FileLike | FileLike[] | null): boolean =>
  validateFileSize(doc, FILE_SIZE_LIMITS.CONTACT_DOCUMENTS, 'The file must not be more than 5 MB.') &&
  validateFileFormat(doc, ALLOWED_FORMATS.CONTACT_DOCUMENTS);

export const validateChatImage = (img: FileLike | FileLike[] | null): boolean =>
  validateFileSize(img, FILE_SIZE_LIMITS.CHAT_IMAGES, 'The photo must not be more than 9 MB.');

export const validateAvatar = (image: { assets?: FileLike[] } | null): boolean => {
  const asset = image?.assets?.[0];
  if (!asset) return true;

  const size = asset.fileSize ?? asset.size ?? 0;
  if (size > 0 && size > FILE_SIZE_LIMITS.AVATAR) {
    error('File size error', 'The file must not be more than 5 MB.');
    return false;
  }
  return validateFileFormat(asset, ALLOWED_FORMATS.AVATAR);
};