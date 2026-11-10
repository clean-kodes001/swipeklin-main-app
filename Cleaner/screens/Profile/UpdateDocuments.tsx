// Cleaner/screens/Profile/UpdateDocuments.tsx
import React from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';

import { Screen, Button, Head } from '../../ui';
import { useTheme } from '@theme';
import DocumentPicker from '../../components/Inputs/DocumentPicker';
import { processImageUri } from '../../utils/processImageUri';
import { uploadDocument } from '../../store/actions/profile/uploadDocument';
import { formHandler } from '../../utils/formhandler';
import { processSuccessMessage } from '../../utils/processSuccessMessage';

const UpdateDocuments: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();
  const { user } = useSelector((s: any) => s.user);

  const onSubmit = async (values: any) => {
    const toField = (v: any) =>
      typeof v === 'string' ? v : processImageUri(v, 'file');
    const formData = new FormData();
    formData.append('driver_license_front', toField(values.driver_license_front));
    formData.append('driver_license_back', toField(values.driver_license_back));
    formData.append('valid_id_front', toField(values.valid_id_front));
    formData.append('valid_id_back', toField(values.valid_id_back));
    formData.append('insurance', toField(values.cleanerInsurance));
    formData.append('police_check', toField(values.backgroundCheck));
    formData.append('vulnurability', toField(values.vulnurability));

    try {
      await dispatch(
        uploadDocument({
          nextStage: null,
          navigation,
          data: formData,
          nextPage: null,
          isUpdate: true,
        }),
      ).unwrap();
      processSuccessMessage(t('toasts.documents_submitted'));
      form.resetForm();
    } catch {}
  };

  const form = useFormik<any>({
    initialValues: {
      driver_license_front: user.document?.driver_license_front ?? null,
      driver_license_back: user.document?.driver_license_back ?? null,
      valid_id_front: user.document?.valid_id_front ?? null,
      valid_id_back: user.document?.valid_id_back ?? null,
      cleanerInsurance: user.document?.insurance ?? null,
      backgroundCheck: user.document?.police_check ?? null,
      vulnurability: user.document?.vulnurability ?? null,
    },
    enableReinitialize: true,
    onSubmit,
  });

  const render = (formKey: string, linkKey: string, labelKey: string) => (
    <DocumentPicker
      key={formKey}
      {...formHandler(formKey, form, null, null, null, true)}
      documentUrl={user?.document?.[linkKey]}
      onChangeValue={(v: any) => form.setFieldValue(formKey, v)}
      label={t(`documents.${labelKey}`)}
      mainStyles={{ width: '100%' }}
    />
  );

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Head
          pageTitle={t('documents.profile_documents')}
          type={2}
          navigation={navigation}
        />
      </View>
      <Screen padded scroll keyboardAvoiding background="background">
        <View style={{ gap: 8 }}>
          {render('driver_license_front', 'driver_license_front_link', 'driver_license_front')}
          {render('driver_license_back', 'driver_license_back_link', 'driver_license_back')}
          {render('valid_id_front', 'valid_id_front_link', 'valid_id_front')}
          {render('valid_id_back', 'valid_id_back_link', 'valid_id_back')}
          {render('cleanerInsurance', 'insurance_link', 'cleaner_insurance')}
          {render('backgroundCheck', 'police_check_link', 'police_background_check')}
          {render('vulnurability', 'vulnurability_link', 'vulnerability_sector_check')}
        </View>
        <Button
          label={t('rate.submit')}
          disabled={!form.dirty}
          onPress={() => form.handleSubmit()}
          size="lg"
          fullWidth
          style={{ marginVertical: 20 }}
        />
      </Screen>
    </Screen>
  );
};

export default UpdateDocuments;