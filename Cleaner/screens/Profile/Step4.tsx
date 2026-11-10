// Cleaner/screens/Profile/Step4.tsx
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';

import { Screen, Button } from '../../ui';
import { useTheme } from '@theme';
import StepsTopbar from '../../components/Onboarding/StepsBar';
import DocumentPicker from '../../components/Inputs/DocumentPicker';
import { uploadDocument } from '../../store/actions/profile/uploadDocument';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { logOut } from '../../store/reducer/userSlice';
import { processImageUri } from '../../utils/processImageUri';

const FIELD_TO_API_NAME: Record<string, string> = {
  driver_license_front: 'driver_license_front',
  driver_license_back: 'driver_license_back',
  valid_id_front: 'valid_id_front',
  valid_id_back: 'valid_id_back',
  cleanerInsurance: 'insurance',
  backgroundCheck: 'police_check',
  vulnurability: 'vulnurability',
};

const DOCUMENT_FIELDS = [
  { formKey: 'driver_license_front', linkKey: 'driver_license_front_link' },
  { formKey: 'driver_license_back', linkKey: 'driver_license_back_link' },
  { formKey: 'valid_id_front', linkKey: 'valid_id_front_link' },
  { formKey: 'valid_id_back', linkKey: 'valid_id_back_link' },
  { formKey: 'cleanerInsurance', linkKey: 'insurance_link' },
  { formKey: 'backgroundCheck', linkKey: 'police_check_link' },
  { formKey: 'vulnurability', linkKey: 'vulnurability_link' },
];

const convertDocumentLink = (link: string | null) =>
  !link
    ? null
    : [
        {
          name: link.split('/').pop() || 'document',
          uri: link,
          fileCopyUri: link,
          type: 'application/pdf',
        },
      ];

const Step4: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { user, onboardingStatus } = useSelector((s: any) => s.user);
  const dispatch = useDispatch<any>();
  const [documentStatus, setDocumentStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  const onboarding = onboardingStatus?.onboarding_status;
  const isDocUpdate = onboarding?.document_upload === 1 || onboarding?.document_upload === true;
  const requiredDocFieldsRaw = Array.isArray(onboarding?.required_document_fields)
    ? onboarding.required_document_fields
    : [];
  const granular = isDocUpdate && requiredDocFieldsRaw.length > 0;

  const docFieldToFormKey: Record<string, string> = {
    driver_license_front: 'driver_license_front',
    driver_license_back: 'driver_license_back',
    valid_id_front: 'valid_id_front',
    valid_id_back: 'valid_id_back',
    insurance: 'cleanerInsurance',
    police_check: 'backgroundCheck',
    vulnurability: 'vulnurability',
  };

  const requiredDocFormFields = granular
    ? requiredDocFieldsRaw.map((k: string) => docFieldToFormKey[k]).filter(Boolean)
    : [];

  const isDocRequired = (k: string) => granular && requiredDocFormFields.includes(k);
  const isDocDisabled = (k: string) =>
    (granular && !requiredDocFormFields.includes(k)) || documentStatus[k] === 'saving';

  const getDocumentUrl = (formKey: string, url: string | null) => {
    if (!isDocUpdate) return url;
    if (granular) return requiredDocFormFields.includes(formKey) ? null : url;
    return null;
  };

  const documentError = (k: string) => {
    if (documentStatus[k] === 'error') {
      return t('onboarding.document_save_failed', { defaultValue: 'Upload failed — tap to retry' });
    }
    if (isDocRequired(k) && !form.values?.[k]) {
      return t('validation.required', { defaultValue: 'Required' });
    }
    return undefined;
  };

  const form = useFormik<any>({ initialValues: {}, onSubmit: () => {} });

  useEffect(() => {
    const documentData = onboardingStatus?.document_data ?? null;
    const initialValues: any = {};
    DOCUMENT_FIELDS.forEach(({ formKey, linkKey }) => {
      if (isDocRequired(formKey)) {
        initialValues[formKey] = null;
        return;
      }
      const link = documentData?.[linkKey] || user?.document?.[linkKey] || null;
      initialValues[formKey] = convertDocumentLink(link);
    });
    form.setValues(initialValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardingStatus, user?.document]);

  const saveDocumentField = async (formKey: string, value: any) => {
    form.setFieldValue(formKey, value);
    if (!value || !Array.isArray(value) || value.length === 0) return;
    const processed = processImageUri(value, 'file');
    if (!processed) {
      setDocumentStatus((s) => ({ ...s, [formKey]: 'error' }));
      return;
    }
    setDocumentStatus((s) => ({ ...s, [formKey]: 'saving' }));
    const formData = new FormData();
    formData.append(FIELD_TO_API_NAME[formKey], processed);
    try {
      await dispatch(uploadDocument({ navigation, data: formData, isUpdate: true, nextStage: null, nextPage: null })).unwrap();
      await dispatch(getOnboardingStatus());
      setDocumentStatus((s) => ({ ...s, [formKey]: 'saved' }));
    } catch {
      setDocumentStatus((s) => ({ ...s, [formKey]: 'error' }));
    }
  };

  const isFieldSatisfied = ({ formKey, linkKey }: any) => {
    if (documentStatus[formKey] === 'saved') return true;
    if (documentStatus[formKey] === 'saving' || documentStatus[formKey] === 'error') return false;
    if (isDocUpdate && !granular) return false;
    if (isDocRequired(formKey)) return false;
    return !!(user?.document?.[linkKey] || onboardingStatus?.document_data?.[linkKey]);
  };

  const isButtonDisabled = () => !DOCUMENT_FIELDS.every(isFieldSatisfied);

  const handleNext = async () => {
    const result = await dispatch(getOnboardingStatus());
    const fresh = result.payload;
    if (
      fresh?.onboarding_status?.bio_data === 1 ||
      fresh?.onboarding_status?.bio_data === true
    ) {
      navigation.navigate('step3');
      return;
    }
    const trainingDone =
      user?.document?.training_status === 1 || user?.document?.training_status === true;
    if (trainingDone) navigation.navigate('successInfo');
    else navigation.reset({ index: 0, routes: [{ name: 'step5' }] });
  };

  const renderPicker = (formKey: string, linkKey: string, labelKey: string) => (
    <DocumentPicker
      key={formKey}
      {...(form.values[formKey] !== undefined ? { value: form.values[formKey] } : {})}
      error={documentError(formKey)}
      validationType="onboarding"
      disabled={isDocDisabled(formKey)}
      onChangeValue={(v: any) => saveDocumentField(formKey, v)}
      documentUrl={getDocumentUrl(
        formKey,
        user?.document?.[linkKey] ||
          onboardingStatus?.document_data?.[linkKey] ||
          null,
      )}
      label={t(`documents.${labelKey}`)}
      mainStyles={{ width: '100%' }}
    />
  );

  return (
    <Screen>
      <StepsTopbar />
      <Screen padded scroll keyboardAvoiding background="background">
        <View style={{ gap: 8 }}>
          {renderPicker('driver_license_front', 'driver_license_front_link', 'driver_license_front')}
          {renderPicker('driver_license_back', 'driver_license_back_link', 'driver_license_back')}
          {renderPicker('valid_id_front', 'valid_id_front_link', 'valid_id_front')}
          {renderPicker('valid_id_back', 'valid_id_back_link', 'valid_id_back')}
          {renderPicker('cleanerInsurance', 'insurance_link', 'cleaner_insurance')}
          {renderPicker('backgroundCheck', 'police_check_link', 'police_background_check')}
          {renderPicker('vulnurability', 'vulnurability_link', 'vulnerability_sector_check')}
        </View>

        <Button
          label={t('common.next')}
          disabled={isButtonDisabled()}
          onPress={handleNext}
          size="lg"
          fullWidth
          style={{ marginVertical: 16 }}
        />
        <Button
          label={t('common.logout_and_come_back')}
          variant="outline"
          onPress={() => dispatch(logOut())}
          size="lg"
          fullWidth
          style={{ marginBottom: 16 }}
        />
      </Screen>
    </Screen>
  );
};

export default Step4;