// Customer/src/lib/media/processImageUri.ts
import { Platform } from 'react-native';

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
};

const resolveMimeType = (declaredType?: string, filename?: string): string => {
  if (declaredType) return declaredType;
  const ext = /\.(\w+)$/.exec(filename ?? '')?.[1]?.toLowerCase();
  return (ext && EXTENSION_MIME_MAP[ext]) || 'application/octet-stream';
};

interface PickerAsset {
  uri?: string;
  fileCopyUri?: string;
  name?: string;
  fileName?: string;
  type?: string;
  size?: number;
  fileSize?: number;
}

export const processImageUri = (
  image: PickerAsset[],
  type: 'file' | 'image',
  multiple = false,
): any => {
  const build = (asset: PickerAsset) => {
    const source = asset.fileCopyUri ?? asset.uri ?? '';
    const uri =
      Platform.OS === 'android'
        ? source
        : source.replace('file://', '');
    const filename = source.split('/').pop() ?? '';
    const name = asset.name ?? asset.fileName ?? filename;
    const mimeType = resolveMimeType(asset.type, name);
    return { uri, name, type: mimeType };
  };

  if (multiple) return image.map(build);
  if (type === 'file') return build(image[0]);
  return build(image[0]);
};