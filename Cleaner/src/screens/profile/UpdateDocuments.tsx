// src/screens/profile/UpdateDocuments.tsx
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Button, Divider } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/types';
import type { DocumentField } from '../../domain/models/document';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'UpdateDocuments'>;

interface FieldDef {
  key: DocumentField;
  labelKey: string;
  linkKey: string;
}

const FIELDS: FieldDef[] = [
  { key: 'driver_license_front', labelKey: 'documents.driver_license_front', linkKey: 'driver_license_front_link' },
  { key: 'driver_license_back',  labelKey: 'documents.driver_license_back',  linkKey: 'driver_license_back_link'  },
  { key: 'valid_id_front',       labelKey: 'documents.valid_id_front',       linkKey: 'valid_id_front_link'       },
  { key: 'valid_id_back',        labelKey: 'documents.valid_id_back',        linkKey: 'valid_id_back_link'        },
  { key: 'insurance',            labelKey: 'documents.cleaner_insurance',    linkKey: 'insurance_link'            },
  { key: 'police_check',         labelKey: 'documents.police_background_check', linkKey: 'police_check_link'      },
  { key: 'vulnurability',        labelKey: 'documents.vulnerability_sector_check', linkKey: 'vulnurability_link'   },
];

// ── Helpers ───────────────────────────────────────────────────────
const isImageUri = (uri: string): boolean =>
  /\.(jpe?g|png|gif|webp|heic)$/i.test(uri) || uri.startsWith('file://') === false;

const fileNameFromUri = (uri: string): string => {
  const parts = uri.split('/');
  const last = parts[parts.length - 1] ?? 'document';
  // strip query string if any
  return last.split('?')[0];
};

const isPdfUri = (uri: string): boolean => /\.pdf$/i.test(uri.split('?')[0]);

// ── Component ─────────────────────────────────────────────────────
export default function UpdateDocumentsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const [pending, setPending] = useState<Partial<Record<DocumentField, string>>>({});
  const [saving, setSaving] = useState(false);

  // which field is being edited (for the bottom sheet)
  const [sheetField, setSheetField] = useState<DocumentField | null>(null);

  // ── Pickers ────────────────────────────────────────────────────
  const takePhoto = async (field: DocumentField) => {
    setSheetField(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
        t('common.camera_permission_message', {
          defaultValue: 'SwipeKlin needs camera access to take photos.',
        }),
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPending((prev) => ({ ...prev, [field]: result.assets[0].uri }));
    }
  };

  const pickFromGallery = async (field: DocumentField) => {
    setSheetField(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
        t('profile.documents.permDenied', {
          defaultValue: 'Enable photo library access in Settings.',
        }),
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPending((prev) => ({ ...prev, [field]: result.assets[0].uri }));
    }
  };

  const pickFile = async (field: DocumentField) => {
    setSheetField(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/*',
        ],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (asset?.uri) {
        setPending((prev) => ({ ...prev, [field]: asset.uri }));
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.log('Document picker error:', err);
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('documents.pickFailed', { defaultValue: 'Could not open the file picker.' }),
      );
    }
  };

  // ── Save ───────────────────────────────────────────────────────
  const submit = async () => {
    if (Object.keys(pending).length === 0) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 700));
    setSaving(false);
    setPending({});
    navigation.goBack();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('documents.profile_documents', { defaultValue: 'Documents' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
          {t('documents.intro', {
            defaultValue:
              'Tap a document to replace it. All documents are reviewed by our team before taking effect.',
          })}
        </Text>

        <Card>
          {FIELDS.map((f, i) => {
            const uploadedLink = (user?.document as Record<string, string> | undefined)?.[f.linkKey];
            const preview = pending[f.key] || uploadedLink;
            const isNew = !!pending[f.key];
            const showImagePreview = preview && isImageUri(preview);
            const showPdfPreview = preview && isPdfUri(preview);

            return (
              <View key={f.key}>
                <TouchableOpacity
                  onPress={() => setSheetField(f.key)}
                  activeOpacity={0.75}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: spacing.md,
                    gap: spacing.md,
                  }}
                >
                  {/* Preview / icon */}
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: radius.md,
                      backgroundColor: preview
                        ? `${colors.primary}14`
                        : colors.surfaceMuted,
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {showImagePreview ? (
                      <Image
                        source={{ uri: preview! }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : showPdfPreview ? (
                      <Feather name="file-text" size={20} color={colors.primary} />
                    ) : (
                      <Feather name="file" size={18} color={colors.textMuted} />
                    )}
                  </View>

                  {/* Label + status */}
                  <View style={{ flex: 1 }}>
                    <Text variant="bodySmall" numberOfLines={2} style={{ fontWeight: '500' }}>
                      {t(f.labelKey)}
                    </Text>
                    {preview && !showImagePreview ? (
                      <Text
                        variant="caption"
                        color={isNew ? 'primary' : 'textMuted'}
                        numberOfLines={1}
                        style={{ marginTop: 2, fontSize: 11 }}
                      >
                        {fileNameFromUri(preview)}
                      </Text>
                    ) : (
                      <Text
                        variant="caption"
                        color={isNew ? 'primary' : 'textMuted'}
                        style={{ marginTop: 1 }}
                      >
                        {isNew
                          ? t('profile.documents.pending', { defaultValue: 'Ready to save' })
                          : preview
                          ? t('profile.documents.uploaded', { defaultValue: 'Uploaded' })
                          : t('profile.documents.missing', {
                              defaultValue: 'Not uploaded yet',
                            })}
                      </Text>
                    )}
                  </View>

                  {/* Right icon — document indicator, not camera */}
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: `${colors.primary}0F`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather name="upload" size={15} color={colors.primary} />
                  </View>
                </TouchableOpacity>
                {i < FIELDS.length - 1 && <Divider />}
              </View>
            );
          })}
        </Card>

        <Button
          label={
            saving
              ? t('common.please_wait', { defaultValue: 'Saving…' })
              : t('common.save', { defaultValue: 'Save changes' })
          }
          onPress={submit}
          loading={saving}
          disabled={saving || Object.keys(pending).length === 0}
          size="lg"
        />
      </ScrollView>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── Source picker bottom sheet ───────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={!!sheetField}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSheetField(null)}
      >
        <Pressable
          onPress={() => setSheetField(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'flex-end',
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xl,
              paddingHorizontal: spacing.lg,
            }}
          >
            {/* Handle */}
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderStrong,
                alignSelf: 'center',
                marginBottom: spacing.lg,
              }}
            />

            <Text variant="h3" align="center" style={{ marginBottom: spacing.lg }}>
              {t('documents.chooseSource', { defaultValue: 'Add document' })}
            </Text>

            {/* Take a photo */}
            <SourceOption
              icon="camera"
              label={t('documents.takePhoto', { defaultValue: 'Take a photo' })}
              description={t('documents.takePhotoDesc', {
                defaultValue: 'Capture the document with your camera',
              })}
              onPress={() => sheetField && takePhoto(sheetField)}
            />

            {/* Choose from gallery */}
            <SourceOption
              icon="image"
              label={t('documents.fromGallery', { defaultValue: 'Choose from gallery' })}
              description={t('documents.fromGalleryDesc', {
                defaultValue: 'Select a photo from your library',
              })}
              onPress={() => sheetField && pickFromGallery(sheetField)}
            />

            {/* Choose a file */}
            <SourceOption
              icon="file-text"
              label={t('documents.fromFiles', { defaultValue: 'Choose a file' })}
              description={t('documents.fromFilesDesc', {
                defaultValue: 'PDF, DOCX, or image from your storage',
              })}
              onPress={() => sheetField && pickFile(sheetField)}
            />

            <Button
              label={t('common.cancel', { defaultValue: 'Cancel' })}
              variant="ghost"
              onPress={() => setSheetField(null)}
              style={{ marginTop: spacing.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

// ── Source option row ─────────────────────────────────────────────
const SourceOption: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description: string;
  onPress: () => void;
}> = ({ icon, label, description, onPress }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceMuted,
        marginBottom: spacing.sm,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: `${colors.primary}14`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" style={{ fontWeight: '600', fontSize: 14 }}>
          {label}
        </Text>
        <Text
          variant="caption"
          color="textMuted"
          numberOfLines={1}
          style={{ marginTop: 2, fontSize: 11 }}
        >
          {description}
        </Text>
      </View>
      <Feather name="chevron-right" size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
};