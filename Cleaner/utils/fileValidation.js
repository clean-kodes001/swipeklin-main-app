// Cleaner/utils/fileValidation.js
import { Alert } from 'react-native';

/**
 * File-size limits (bytes). Matches the backend's max_upload rules.
 */
export const FILE_SIZE_LIMITS = {
  AVATAR: 5 * 1024 * 1024,
  DOCUMENTS: 9 * 1024 * 1024,
  CHAT_IMAGES: 9 * 1024 * 1024,
  CONTACT_DOCUMENTS: 2 * 1024 * 1024,
};

const AVATAR_MIME = /^image\/(jpe?g|png|gif|webp|heic)$/i;
const IMAGE_MIME = /^image\//i;
const DOC_MIME = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/)/i;

const getSize = file => {
  if (!file) return 0;
  return Number(file.fileSize ?? file.size ?? 0);
};

const showSizeError = mb => {
  Alert.alert(
    'File Size Error',
    `The file must not be more than ${mb}MB.`,
  );
};

/**
 * @param {object|Array|object} result — accepts any of:
 *   - an expo-image-picker result   → { assets: [{ uri, fileSize, type, fileName }, ...] }
 *   - an array of assets             → [ { uri, fileSize, type, fileName }, ... ]
 *   - a single bare asset            → { uri, fileSize, type, fileName }
 * @returns true | false — false triggers an Alert itself (callers can just `if (!validateAvatar(res)) return`)
 */
export const validateAvatar = result => {
  let asset = null;
  if (result?.assets?.length) {
    asset = result.assets[0];
  } else if (Array.isArray(result) && result.length) {
    asset = result[0];
  } else if (result?.uri) {
    asset = result;
  }
  if (!asset) return false;

  const size = getSize(asset);
  if (size && size > FILE_SIZE_LIMITS.AVATAR) {
    showSizeError(5);
    return false;
  }

  const name = asset?.fileName ?? asset?.name ?? asset?.uri ?? '';
  const extOk = /\.(jpe?g|png|gif|webp|heic)$/i.test(name);
  const mimeOk = asset?.type ? AVATAR_MIME.test(asset.type) : true;
  if (!extOk && !mimeOk) {
    Alert.alert('Invalid File', 'Please choose a JPG, PNG, GIF, or WEBP image.');
    return false;
  }
  return true;
};

/**
 * @param {Array|object} files — DocumentPicker result(s) with { name, size, type, uri }
 */
export const validateOnboardingDocument = files => {
  const list = Array.isArray(files) ? files : [files];
  if (!list.length) return false;

  for (const f of list) {
    const size = getSize(f);
    if (size && size > FILE_SIZE_LIMITS.DOCUMENTS) {
      showSizeError(9);
      return false;
    }
    const name = f?.name ?? f?.uri ?? '';
    const ok = DOC_MIME.test(f?.type ?? '') || /\.(pdf|doc|docx|jpe?g|png)$/i.test(name);
    if (!ok) {
      Alert.alert('Invalid File', 'Please upload a PDF, DOC, DOCX, or image.');
      return false;
    }
  }
  return true;
};

export const validateChatImage = files => {
  const list = Array.isArray(files) ? files : [files];
  if (!list.length) return false;

  for (const f of list) {
    const size = getSize(f);
    if (size && size > FILE_SIZE_LIMITS.CHAT_IMAGES) {
      showSizeError(9);
      return false;
    }
    const name = f?.name ?? f?.uri ?? '';
    const ok = IMAGE_MIME.test(f?.type ?? '') || /\.(jpe?g|png|gif|webp|heic)$/i.test(name);
    if (!ok) {
      Alert.alert('Invalid File', 'Please choose an image file.');
      return false;
    }
  }
  return true;
};

export const validateContactDocument = files => {
  const list = Array.isArray(files) ? files : [files];
  if (!list.length) return false;

  for (const f of list) {
    const size = getSize(f);
    if (size && size > FILE_SIZE_LIMITS.CONTACT_DOCUMENTS) {
      showSizeError(2);
      return false;
    }
    const name = f?.name ?? f?.uri ?? '';
    const ok = DOC_MIME.test(f?.type ?? '') || /\.(pdf|doc|docx|jpe?g|png)$/i.test(name);
    if (!ok) {
      Alert.alert('Invalid File', 'Please upload a PDF, DOC, DOCX, or image.');
      return false;
    }
  }
  return true;
};