// Cleaner/screens/Profile/ContactSupport.tsx
import React from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

import { Screen, Text, Button, Head } from '../../ui';
import { useTheme } from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';
import Select from '../../components/Inputs/Select';
import DatePicker from '../../components/Inputs/DatePicker';
import DocumentPicker from '../../components/Inputs/DocumentPicker';
import { formHandler } from '../../utils/formhandler';
import { formatDateOnly } from '../../utils/dateOnly';
import { _supportSchema } from '../../utils/validationSchemas';
import { contactSupport } from '../../store/actions/profile/contactSupport';
import { processImageUri } from '../../utils/processImageUri';

const ContactSupport: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const { unAuthenticated } = useSelector((s: any) => s.data);
  const { user } = useSelector((s: any) => s.user);
  const dispatch = useDispatch<any>();

  const onSubmit = (values: any) => {
    const formData = new FormData();
    const ident = typeof values.document === 'string'
      ? values.document
      : processImageUri(values.document, 'file');
    formData.append('first_name', values.first_name);
    formData.append('task_type_id', '2');
    formData.append('document', ident);
    formData.append('last_name', values.last_name);
    formData.append('other_name', values.other_name);
    formData.append('dob', values.dob);
    formData.append('gender_id', String(values?.gender?.id ?? 0));
    dispatch(
      contactSupport({
        payload: formData,
        callBack: () => navigation.goBack(),
      }),
    );
  };

  const form = useFormik<any>({
    initialValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      other_name: user?.other_name || '',
      document: null,
      dob: formatDateOnly(user?.dob),
      gender: user?.gender_id
        ? unAuthenticated?.gender?.find((g: any) => g.id === user.gender_id)
        : '',
    },
    validationSchema: _supportSchema,
    onSubmit,
    enableReinitialize: true,
  });

  const _genders = [
    ...(unAuthenticated?.gender || []),
    { id: 0, name: t('profile.gender_not_identify') },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Head pageTitle={t('contactSupport.title')} type={2} navigation={navigation} />
      </View>

      <Screen padded scroll keyboardAvoiding background="background">
        <Text variant="bodySmall" weight="bold" style={{ marginVertical: 8 }}>
          {t('contactSupport.current_info_heading')}
        </Text>

        <InfoRow
          icon={<Ionicons name="person-outline" size={22} color={colors.textPrimary} />}
          label={t('contactSupport.name_label')}
          value={user?.name}
        />
        <InfoRow
          icon={<MaterialCommunityIcons name="gender-male-female" size={22} color={colors.textPrimary} />}
          label={t('contactSupport.gender_label')}
          value={user?.gender?.name}
        />
        <InfoRow
          icon={<MaterialCommunityIcons name="cake" size={22} color={colors.textPrimary} />}
          label={t('contactSupport.dob_label')}
          value={user?.dob}
        />

        <Text variant="bodySmall" weight="bold" style={{ marginTop: 20, marginBottom: 8 }}>
          {t('contactSupport.change_to_heading')}
        </Text>

        <TextInputField
          {...formHandler('first_name', form)}
          placeholder={t('contactSupport.label_first_name_placeholder')}
          label={t('contactSupport.label_first_name')}
        />
        <TextInputField
          {...formHandler('other_name', form)}
          placeholder={t('contactSupport.label_other_name_placeholder')}
          label={t('contactSupport.label_other_name')}
        />
        <TextInputField
          {...formHandler('last_name', form)}
          placeholder={t('contactSupport.label_last_name_placeholder')}
          label={t('contactSupport.label_last_name')}
        />

        <Select
          disabled={false}
          {...formHandler('gender', form)}
          onValueChange={(text: string, id: any) => form.setFieldValue('gender', { name: text, id })}
          label={t('contactSupport.label_gender')}
          list={_genders}
        />
        <DatePicker
          fullWidth
          label={t('contactSupport.label_dob')}
          {...formHandler('dob', form)}
          mode="date"
          placeholder={t('contactSupport.placeholder_dob')}
          maximumDate={new Date(new Date().getFullYear() - 18, new Date().getMonth(), new Date().getDate())}
        />
        <DocumentPicker
          validationType="contact"
          {...formHandler('document', form, null, null, null, true)}
          onChangeValue={(v: any) => form.setFieldValue('document', v)}
          label={t('contactSupport.attach_id_label')}
        />

        <Button
          label={t('common.submit')}
          disabled={!form.dirty || !form.isValid}
          onPress={() => form.handleSubmit()}
          size="lg"
          fullWidth
          style={{ marginVertical: 16 }}
        />
      </Screen>
    </Screen>
  );
};

const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) => {
  const { theme } = useTheme();
  const { colors } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        marginVertical: 4,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
      }}
    >
      {icon}
      <View style={{ gap: 2, flex: 1 }}>
        <Text variant="bodySmall" weight="semibold">{label}</Text>
        <Text variant="bodySmall" color="textSecondary">{value || '—'}</Text>
      </View>
    </View>
  );
};

export default ContactSupport;