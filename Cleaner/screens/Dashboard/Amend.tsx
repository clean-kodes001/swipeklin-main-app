// Cleaner/screens/Dashboard/Amend.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Keyboard,
  Pressable,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import BottomSheet, { BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import NumberSelect from '../../components/Inputs/NumberSelect';
import { amend } from '../../store/actions/dashboard/amend';

const { width, height } = Dimensions.get('window');

const Amend: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { data } = route.params ?? {};
  const dispatch = useDispatch<any>();

  const bottomSheetRef = useRef<BottomSheet>(null);
  const [showModal, setShowModal] = useState(false);

  const form = useFormik<any>({
    initialValues: {
      bedrooms_min: 1,
      ammendment_comment: '',
      bedrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.bedrooms : data?.bedrooms,
      washrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.washrooms : data?.washrooms,
      kitchens: data?.clean_amend?.status === 1 ? data?.clean_amend?.kitchens : data?.kitchens,
      otherrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.otherrooms : data?.otherrooms,
      livingrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.livingrooms : data?.livingrooms,
      dinningrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.dinningrooms : data?.dinningrooms,
      laundryrooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.laundryrooms : data?.laundryrooms,
      officerooms: data?.clean_amend?.status === 1 ? data?.clean_amend?.officerooms : data?.officerooms,
      refridgerator: data?.clean_amend?.status === 1 ? data?.clean_amend?.extras?.refridgerator : data?.extras?.refridgerator,
      stove: data?.clean_amend?.status === 1 ? data?.clean_amend?.extras?.stove : data?.extras?.stove,
      stove_min: data?.clean_type_id === 2 || data?.clean_type_id === 3 ? 1 : 0,
      dish_washer: data?.clean_amend?.status === 1 ? data?.clean_amend?.extras?.dish_washer : data?.extras?.dish_washer,
      dish_washer_min: data?.clean_type_id === 2 ? 1 : 0,
      microwave: data?.clean_amend?.status === 1 ? data?.clean_amend?.extras?.microwave : data?.extras?.microwave,
      microwave_min: data?.clean_type_id === 2 || data?.clean_type_id === 3 ? 1 : 0,
    },
    onSubmit: (values) => {
      const payload = {
        location: data?.location,
        position: data?.position,
        clean_type_id: data?.clean_type_id,
        cleaners: data?.cleaners,
        bedrooms: values.bedrooms,
        washrooms: values.washrooms,
        kitchens: values.kitchens,
        otherrooms: values.otherrooms,
        livingrooms: values.livingrooms,
        dinningrooms: values.dinningrooms,
        laundryrooms: values.laundryrooms,
        officerooms: values.officerooms,
        extras: {
          refridgerator: values.refridgerator,
          stove: values.stove,
          dish_washer: values.dish_washer,
          microwave: values.microwave,
        },
        ammendment_comment: values.ammendment_comment,
      };
      dispatch(amend({ data: payload, navigation }));
    },
  });

  return (
    <Screen edges={['top', 'bottom']}>
      <GestureHandlerRootView style={{ flex: 1, zIndex: 10 }}>
        <BottomSheet
          ref={bottomSheetRef}
          index={0}
          enableDynamicSizing={false}
          snapPoints={['100%']}
          keyboardBehavior="interactive"
          keyboardBlurBehavior="restore"
          android_keyboardInputMode="adjustResize"
          backgroundStyle={{ backgroundColor: colors.surface }}
          handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
        >
          <BottomSheetScrollView
            contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 18, paddingBottom: 350 }}
          >
            <Pressable onPress={() => Keyboard.dismiss()}>
              <Text variant="h3" align="center">{t('cleanDetails.amend_cleaning_title')}</Text>
            </Pressable>

            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.bedrooms'), id: 'bedrooms' }} />
                <NumberSelect form={form} item={{ name: t('cleanDetails.washrooms'), id: 'washrooms' }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.kitchens'), id: 'kitchens' }} />
                <NumberSelect
                  moreInfo
                  onClickMoreInfo={() => setShowModal(true)}
                  form={form}
                  item={{ name: t('cleanDetails.other_rooms'), id: 'otherrooms' }}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.living_family_rooms'), id: 'livingrooms' }} />
                <NumberSelect form={form} item={{ name: t('cleanDetails.dinning_rooms'), id: 'dinningrooms' }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.laundry_rooms'), id: 'laundryrooms' }} />
                <NumberSelect form={form} item={{ name: t('cleanDetails.office_den_rooms'), id: 'officerooms' }} />
              </View>

              <Text variant="bodySmall" weight="medium" style={{ marginTop: 30 }}>
                {t('cleanDetails.extras_optional')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.refrigerators'), id: 'refridgerator' }} />
                <NumberSelect form={form} item={{ name: t('cleanDetails.stoves'), id: 'stove' }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <NumberSelect form={form} item={{ name: t('cleanDetails.dish_washer'), id: 'dish_washer' }} />
                <NumberSelect form={form} item={{ name: t('cleanDetails.microwave'), id: 'microwave' }} />
              </View>

              <View style={{ marginTop: 12 }}>
                <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
                  {t('cleanDetails.comment_optional')}
                </Text>
                <View
                  style={{
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surface,
                    minHeight: 52,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                  }}
                >
                  <BottomSheetTextInput
                    style={{
                      color: colors.textPrimary,
                      fontSize: 15,
                      fontFamily: theme.fonts.regular,
                      paddingVertical: 0,
                    }}
                    value={form.values.ammendment_comment}
                    onChangeText={(text) => form.setFieldValue('ammendment_comment', text)}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
                {form.errors.ammendment_comment ? (
                  <Text variant="caption" color="danger" style={{ marginTop: 4 }}>
                    {String(form.errors.ammendment_comment)}
                  </Text>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <Button
                  label={t('common.back')}
                  onPress={() => navigation.goBack()}
                  variant="secondary"
                  size="md"
                  style={{ flex: 1 }}
                />
                <Button
                  label={t('common.submit')}
                  onPress={() => form.handleSubmit()}
                  size="md"
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </BottomSheetScrollView>
        </BottomSheet>

        {showModal ? (
          <Pressable
            onPress={() => setShowModal(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.backdrop,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 20,
                maxWidth: '85%',
              }}
            >
              <Text variant="h3" align="center">{t('cleanDetails.other_rooms_info')}</Text>
            </View>
          </Pressable>
        ) : null}
      </GestureHandlerRootView>
    </Screen>
  );
};

export default Amend;