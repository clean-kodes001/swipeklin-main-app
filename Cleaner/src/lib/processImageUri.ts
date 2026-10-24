// src/lib/processImageUri.ts
import { Platform } from 'react-native';

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
};

interface ImagePickerAsset {
  uri?: string;
  fileCopyUri?: string;
  name?: string;
  type?: string;
}

const guessMime = (declared: string | undefined, filename: string): string => {
  if (declared) return declared;
  const ext = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase();
  return (ext && EXT_MIME[ext]) || 'application/octet-stream';
};

export interface ProcessedFile {
  uri: string;
  name: string;
  type: string;
}

export const processImageUri = (
  image: ImagePickerAsset[] | null | undefined,
  type: 'file' | 'image' = 'image',
  multiple: boolean = false,
): ProcessedFile | ProcessedFile[] | null => {
  if (!image || !Array.isArray(image) || image.length === 0) {
    return null;
  }

  if (multiple) {
    const results: ProcessedFile[] = [];
    for (const item of image) {
      const sourceUri = item.fileCopyUri ?? item.uri;
      if (!sourceUri) continue;
      const uri =
        Platform.OS === 'android'
          ? sourceUri
          : sourceUri.replace('file://', '');
      const filename = sourceUri.split('/').pop() ?? `file_${Date.now()}`;
      const name = item.name ?? filename;
      results.push({ uri, name, type: guessMime(item.type, name) });
    }
    return results;
  }

  const first = image[0];
  const sourceUri = type === 'file' ? first.fileCopyUri ?? first.uri : first.uri;
  if (!sourceUri) return null;

  const uri =
    Platform.OS === 'android'
      ? sourceUri
      : sourceUri.replace('file://', '');

  const filename = sourceUri.split('/').pop() ?? `file_${Date.now()}`;
  const name = first.name ?? filename;
  const mimeType = guessMime(first.type, name);

  return { uri, name, type: mimeType };
};