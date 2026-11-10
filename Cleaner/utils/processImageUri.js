// Cleaner/utils/processImageUri.js
import { Platform } from 'react-native';

/**
 * Normalise a DocumentPicker / ImagePicker asset for FormData upload.
 *
 *   processImageUri(asset)                     → { uri, name, type }
 *   processImageUri([asset], 'file')           → { uri, name, type }
 *   processImageUri('file:///tmp/x.jpg', 'file') → { uri, name, type }
 *
 * Called from every upload path (Step4, UpdateDocuments, ContactSupport,
 * CleanDeepDetails). Handles:
 *   - iOS `file://` stripping (server rejects it)
 *   - Android `content://` & `file://` (pass-through)
 *   - array vs single object
 *   - `.pdf`, `.doc`, `.docx`, `.jpg`, `.png` MIME inference
 */
const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const inferType = filename => {
  const ext = (filename ?? '').split('.').pop()?.toLowerCase();
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
};

const normalizeOne = (asset, fallbackName = 'file') => {
  if (!asset) return null;

  // Simple string URI
  if (typeof asset === 'string') {
    const filename = asset.split('/').pop() ?? fallbackName;
    const uri = Platform.OS === 'ios' ? asset.replace('file://', '') : asset;
    return { uri, name: filename, type: inferType(filename) };
  }

  const rawUri = asset.uri ?? asset.fileCopyUri ?? asset.file;
  if (!rawUri || typeof rawUri !== 'string') return null;

  const uri =
    Platform.OS === 'ios' && rawUri.startsWith('file://')
      ? rawUri.replace('file://', '')
      : rawUri;

  const name =
    asset.name ??
    asset.fileName ??
    rawUri.split('/').pop() ??
    fallbackName;

  const type = asset.type ?? inferType(name);

  return { uri, name, type };
};

export const processImageUri = (input, _variant) => {
  if (Array.isArray(input)) {
    const first = input.find(Boolean);
    return normalizeOne(first);
  }
  return normalizeOne(input);
};

export default processImageUri;