// Cleaner/components/Inputs/DocumentPicker.tsx
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Linking,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {Directory, File, Paths} from 'expo-file-system';
import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import {Feather, Ionicons} from '@expo/vector-icons';
import {useTranslation} from 'react-i18next';

import {Text} from '../../ui';
import {useTheme} from '@theme';
import {
  validateOnboardingDocument,
  validateChatImage,
  validateContactDocument,
} from '../../utils/fileValidation';

type ValidationType = 'onboarding' | 'chat' | 'contact';

interface Props {
  label?: string;
  style?: StyleProp<ViewStyle>;
  mainStyle?: StyleProp<ViewStyle>;
  noPlaceHolder?: boolean;
  /** @deprecated use `multiple` */
  miltiple?: boolean;
  multiple?: boolean;
  mt?: number;
  error?: string;
  hideError?: boolean;
  onChangeValue?: (value: any) => void;
  small?: boolean;
  documentUrl?: string | null;
  value?: any;
  type?: 'image';
  validationType?: ValidationType;
  onBlur?: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
}

function runValidation(
  files: any[],
  validationType?: ValidationType,
  type?: 'image',
): boolean {
  if (validationType === 'chat') return validateChatImage(files);
  if (validationType === 'contact') return validateContactDocument(files);
  if (validationType === 'onboarding') return validateOnboardingDocument(files);
  if (type === 'image') return validateChatImage(files);
  return validateOnboardingDocument(files);
}

const fileSizeLabel = (bytes?: number | null): string => {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
};

const DocumentPickerRN: React.FC<Props> = ({
  label,
  style,
  mainStyle,
  noPlaceHolder,
  miltiple,
  multiple,
  mt,
  error,
  hideError,
  onChangeValue,
  small,
  documentUrl,
  value,
  type,
  validationType,
  disabled,
}) => {
  const isMultiple = multiple ?? miltiple ?? false;
  const {t} = useTranslation();
  const {theme} = useTheme();
  const {colors, radius, spacing} = theme;

  const [result, setResult] = useState<any>(undefined);

  const userInteractedRef = useRef(false);
  const onChangeRef = useRef(onChangeValue);
  onChangeRef.current = onChangeValue;

  useEffect(() => {
    if (userInteractedRef.current) return;
    setResult(value ?? undefined);
  }, [value]);

  useEffect(() => {
    if (!userInteractedRef.current) return;
    onChangeRef.current?.(result);
  }, [result]);

  const commit = (files: any[]) => {
    userInteractedRef.current = true;
    setResult(files);
  };

  const clearFile = () => {
    userInteractedRef.current = true;
    setResult(undefined);
    onChangeRef.current?.(undefined);
  };

  const handleError = (err: any) => {
    if (isErrorWithCode(err)) {
      if (
        err.code === errorCodes.OPERATION_CANCELED ||
        err.code === errorCodes.IN_PROGRESS
      ) {
        return;
      }
    }
    console.error('[DocumentPicker]', err);
    Alert.alert(t('common.error'), err?.message ?? String(err));
  };

  const copyDocumentToLocal = async (file: any) => {
    try {
      const [localCopy] = await keepLocalCopy({
        files: [
          {
            uri: file.uri,
            fileName: file.name ?? `document_${Date.now()}`,
          },
        ],
        destination: 'cachesDirectory',
      });
      if (localCopy?.status === 'success') {
        return {
          ...file,
          uri: localCopy.localUri,
          fileCopyUri: localCopy.localUri,
        };
      }
      return file;
    } catch {
      return file;
    }
  };

  const copyImageToLocal = async (asset: ImagePicker.ImagePickerAsset) => {
    const fileName =
      asset.fileName ??
      asset.uri.split('/').pop() ??
      `photo_${Date.now()}.jpg`;
    try {
      const dir = new Directory(Paths.cache, 'picked-images');
      if (!dir.exists) dir.create({intermediates: true});
      const dest = new File(dir, `${Date.now()}_${fileName}`);
      const src = new File(asset.uri);
      src.copy(dest);
      return dest.uri;
    } catch (e) {
      console.warn('[DocumentPicker:copyImageToLocal]', e);
      return asset.uri;
    }
  };

  const normalizeImageResult = (
    asset: ImagePicker.ImagePickerAsset,
    localUri: string,
  ) => {
    if (!asset?.uri) return null;
    const fileName =
      asset.fileName ??
      asset.uri.split('/').pop() ??
      `photo_${Date.now()}.jpg`;
    const fileCopyUri = localUri.startsWith('file://')
      ? localUri
      : `file://${localUri}`;
    const size = Number.isFinite(asset.fileSize) ? (asset.fileSize as number) : 0;
    return {
      name: fileName,
      uri: asset.uri,
      fileCopyUri,
      type: asset.mimeType || 'image/jpeg',
      size,
      fileSize: size,
      base64: asset.base64 ?? null,
      width: asset.width,
      height: asset.height,
    };
  };

  const handleImageResult = async (asset: ImagePicker.ImagePickerAsset) => {
    const localUri = await copyImageToLocal(asset);
    const normalized = normalizeImageResult(asset, localUri);
    if (!normalized) return;
    if (!runValidation([normalized], validationType, type)) return;
    commit([normalized]);
  };

  const openPicker = async () => {
    if (disabled) return;
    try {
      const picked = await pick({
        presentationStyle: 'fullScreen',
        type: [types.pdf, types.doc, types.images, types.docx],
      });
      const raw = picked?.[0];
      if (!raw) return;
      const file = await copyDocumentToLocal(raw);
      if (!runValidation([file], validationType, type)) return;
      commit([file]);
    } catch (e) {
      handleError(e);
    }
  };

  const openPickMultiple = async () => {
    if (disabled) return;
    try {
      const picked = await pick({
        presentationStyle: 'fullScreen',
        allowMultiSelection: true,
        type: [types.images],
      });
      if (!picked?.length) return;
      const copied = await Promise.all(picked.map(copyDocumentToLocal));
      if (!runValidation(copied, validationType ?? 'chat', type)) return;
      commit(copied);
    } catch (e) {
      handleError(e);
    }
  };

  const openImageLibrary = async () => {
    if (disabled) return;
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('common.gallery_permission_required_title'),
          t('common.gallery_permission_required_message'),
          [{text: t('common.ok')}],
        );
        return;
      }
      const lib = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsMultipleSelection: false,
        base64: true,
        exif: false,
      });
      if (lib.canceled || !lib.assets?.[0]) return;
      await handleImageResult(lib.assets[0]);
    } catch (e: any) {
      console.error('[DocumentPicker:library]', e);
      Alert.alert(
        t('common.error'),
        t('common.camera_unavailable_choose_gallery'),
      );
    }
  };

  const openCamera = async () => {
    if (disabled) return;
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('common.camera_permission_required_title'),
          t('common.camera_permission_required_message'),
          [
            {text: t('common.cancel'), style: 'cancel'},
            {text: t('common.choose_photo'), onPress: openImageLibrary},
          ],
        );
        return;
      }
      const cam = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        base64: true,
        exif: false,
      });
      if (cam.canceled || !cam.assets?.[0]) return;
      await handleImageResult(cam.assets[0]);
    } catch (e: any) {
      console.error('[DocumentPicker:camera]', e);
      Alert.alert(
        t('common.camera_error_title'),
        `${e?.message ?? ''}. ${t('common.camera_unavailable_choose_gallery')}`,
        [
          {text: t('common.cancel'), style: 'cancel'},
          {text: t('common.choose_photo'), onPress: openImageLibrary},
        ],
      );
    }
  };

  const pickFile = isMultiple ? openPickMultiple : openPicker;

  // ── Derived ──────────────────────────────────────────────────────────
  const localFile = result?.[0];
  const hasLocal = !!localFile?.name;
  const hasRemote = !!(documentUrl && documentUrl.length > 0);
  const hasFile = hasLocal || hasRemote;

  // Sanitise a local filename: strip query + fragment, decode, and if what's
// left looks like a hash / non-ASCII mess, fall back to a readable label.
const sanitizeLocalName = (raw?: string | null): string | null => {
  if (!raw) return null;
  // Strip everything after `?` or `#`
  let name = raw.split('?')[0].split('#')[0];
  try {
    name = decodeURIComponent(name);
  } catch {
    /* leave as-is */
  }
  // Strip directory path if any
  name = name.split('/').pop() ?? name;
  // If it looks like a hash/UUID (no readable words), discard it
  const looksHashed =
    /^[a-f0-9]{8,}/i.test(name) ||
    /^[A-Za-z0-9]{20,}$/.test(name.replace(/[._-]/g, ''));
  if (looksHashed) return null;
  return name.length > 0 ? name : null;
};

// When the local name is unhelpful, use the field's label ("Police Background
// Check") or a generic fallback so the user sees a description, not a slug.
const localName =
  sanitizeLocalName(localFile?.name) ??
  (typeof label === 'string' && label.trim().length > 0
    ? label
    : 'Uploaded document');

// For a server file we NEVER show the URL — only a friendly label.
const remoteName =
  typeof label === 'string' && label.trim().length > 0
    ? label
    : 'Uploaded document';

const fileName = hasLocal ? localName : hasRemote ? remoteName : '';

  const sizeLabel = hasLocal
    ? fileSizeLabel(localFile.fileSize ?? localFile.size ?? null)
    : '';
  const fileCount =
    hasLocal && (result?.length ?? 0) > 1 ? result!.length : null;

  // ── Render ───────────────────────────────────────────────────────────
  return (
    <View
      style={[
        styles.container,
        {marginTop: mt ?? spacing.md},
        style,
        mainStyle,
      ]}>
      {label ? (
        <Text
          variant="label"
          color="textSecondary"
          style={{marginBottom: 6}}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.md,
          },
          disabled && {opacity: 0.55},
        ]}>
        {/* ── Row 1: file name + status ─────────────────────────── */}
        <View style={styles.fileRow}>
          <Ionicons
            name={hasFile ? 'document-text' : 'document-outline'}
            size={small ? 20 : 22}
            color={colors.primary}
            style={{marginTop: 1}}
          />

          <View style={{flex: 1, minWidth: 0}}>
            <Text
              variant="body"
              weight="medium"
              color={hasFile ? 'textPrimary' : 'textMuted'}
              numberOfLines={1}
              style={{fontSize: 14}}>
              {hasFile
                ? fileName
                : t('common.please_upload_file', {
                    defaultValue: 'No file selected',
                  })}
            </Text>

            {hasFile ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 2,
                }}>
                <Ionicons
                  name="checkmark-circle"
                  size={12}
                  color={colors.success}
                />
                <Text
                  variant="caption"
                  color="success"
                  style={{fontSize: 11}}>
                  {hasLocal ? 'Ready to upload' : 'Uploaded'}
                </Text>
                {sizeLabel ? (
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{fontSize: 11}}>
                    · {sizeLabel}
                  </Text>
                ) : null}
                {fileCount ? (
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{fontSize: 11}}>
                    · {fileCount} files
                  </Text>
                ) : null}
              </View>
            ) : noPlaceHolder ? null : (
              <Text
                variant="caption"
                color="textMuted"
                style={{marginTop: 2, fontSize: 11}}>
                Take a photo or pick from files
              </Text>
            )}
          </View>
        </View>

        {/* ── Row 2: actions ────────────────────────────────────── */}
        <View style={styles.actionsRow}>
          {hasLocal ? (
            <>
              <SmallButton
                colors={colors}
                radius={radius}
                label={t('common.change', {defaultValue: 'Replace'})}
                icon={<Feather name="refresh-cw" size={13} color={colors.textPrimary} />}
                onPress={pickFile}
                disabled={disabled}
              />
              <SmallButton
                colors={colors}
                radius={radius}
                label={t('common.remove', {defaultValue: 'Remove'})}
                icon={<Feather name="x" size={13} color={colors.danger} />}
                onPress={clearFile}
                disabled={disabled}
                danger
              />
            </>
          ) : hasRemote ? (
            <>
              <SmallButton
                colors={colors}
                radius={radius}
                label={t('documents.view', {defaultValue: 'View'})}
                icon={<Feather name="eye" size={13} color={colors.textPrimary} />}
                onPress={() => documentUrl && Linking.openURL(documentUrl)}
              />
              <SmallButton
                colors={colors}
                radius={radius}
                label={t('common.change', {defaultValue: 'Replace'})}
                icon={<Feather name="refresh-cw" size={13} color={colors.textPrimary} />}
                onPress={pickFile}
                disabled={disabled}
              />
            </>
          ) : (
            <>
              <BigButton
                colors={colors}
                radius={radius}
                label={t('documents.camera', {defaultValue: 'Take Photo'})}
                icon={<Ionicons name="camera-outline" size={18} color={colors.primary} />}
                onPress={openCamera}
                disabled={disabled}
              />
              <BigButton
                colors={colors}
                radius={radius}
                label={t('documents.upload', {defaultValue: 'Upload File'})}
                icon={<Feather name="folder" size={16} color={colors.primary} />}
                onPress={pickFile}
                disabled={disabled}
              />
            </>
          )}
        </View>
      </View>

      {!hideError && error ? (
        <Text
          variant="caption"
          color="danger"
          style={{marginTop: 6, marginLeft: 4}}>
          {error}
        </Text>
      ) : null}
    </View>
  );
};

// ── Buttons ───────────────────────────────────────────────────────────────
const BigButton: React.FC<{
  colors: any;
  radius: any;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
}> = ({colors, radius, label, icon, onPress, disabled}) => (
  <TouchableOpacity
    activeOpacity={0.7}
    disabled={disabled}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={{
      flex: 1,
      height: 48,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceMuted,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    }}>
    {icon}
    <Text
      variant="bodySmall"
      weight="semibold"
      color="textPrimary"
      style={{fontSize: 13}}>
      {label}
    </Text>
  </TouchableOpacity>
);

const SmallButton: React.FC<{
  colors: any;
  radius: any;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}> = ({colors, radius, label, icon, onPress, disabled, danger}) => (
  <TouchableOpacity
    activeOpacity={0.7}
    disabled={disabled}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      height: 36,
      paddingHorizontal: 12,
      borderRadius: radius.sm,
      backgroundColor: colors.surfaceMuted,
    }}>
    {icon}
    <Text
      variant="bodySmall"
      weight="semibold"
      color={danger ? 'danger' : 'textPrimary'}
      style={{fontSize: 12}}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default DocumentPickerRN;

// ── Styles (constants only — colors come from theme) ──────────────────────
const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  card: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'center',
  },
});