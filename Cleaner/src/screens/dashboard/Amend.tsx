// src/screens/dashboard/Amend.tsx
import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Input, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import { amend } from '../../state/actions/dashboard';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { Clean } from '../../domain/models/clean';

type Nav = NativeStackNavigationProp<MainStackParamList, 'Amend'>;
type Route = RouteProp<MainStackParamList, 'Amend'>;

const NumberField: React.FC<{ label: string; value: number; onChange: (n: number) => void }> = ({
  label,
  value,
  onChange,
}) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  return (
    <View style={{ flex: 1 }}>
      <Text variant="caption" color="textMuted" style={{ marginBottom: 4 }}>
        {label}
      </Text>
      <Input
        value={String(value)}
        onChangeText={(text) => onChange(Number(text.replace(/[^0-9]/g, '')) || 0)}
        keyboardType="number-pad"
      />
    </View>
  );
};

export default function AmendScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const { data, id } = route.params;
  const clean = data as unknown as Clean;

  const [bedrooms, setBedrooms] = useState(clean?.bedrooms ?? 0);
  const [washrooms, setWashrooms] = useState(clean?.washrooms ?? 0);
  const [kitchens, setKitchens] = useState(clean?.kitchens ?? 0);
  const [livingRooms, setLivingRooms] = useState(clean?.livingrooms ?? 0);
  const [otherRooms, setOtherRooms] = useState(clean?.otherrooms ?? 0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    await dispatch(
      amend({
        clean_id: id,
        bedrooms,
        washrooms,
        kitchens,
        otherrooms: otherRooms,
        livingrooms: livingRooms,
        dinningrooms: clean?.dinningrooms ?? 0,
        laundryrooms: clean?.laundryrooms ?? 0,
        officerooms: clean?.officerooms ?? 0,
        extras: {
          refridgerator: clean?.extras?.refridgerator ?? 0,
          stove: clean?.extras?.stove ?? 0,
          dish_washer: clean?.extras?.dish_washer ?? 0,
          microwave: clean?.extras?.microwave ?? 0,
        },
        ammendment_comment: comment,
      }),
    );
    setSaving(false);
    navigation.goBack();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('cleanDetails.amend_cleaning_title', {
            defaultValue: 'Amend cleaning request',
          })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <NumberField
              label={t('cleanDetails.bedrooms', { defaultValue: 'Bedrooms' })}
              value={bedrooms}
              onChange={setBedrooms}
            />
            <NumberField
              label={t('cleanDetails.washrooms', { defaultValue: 'Washrooms' })}
              value={washrooms}
              onChange={setWashrooms}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <NumberField
              label={t('cleanDetails.kitchens', { defaultValue: 'Kitchens' })}
              value={kitchens}
              onChange={setKitchens}
            />
            <NumberField
              label={t('cleanDetails.living_family_rooms', { defaultValue: 'Living rooms' })}
              value={livingRooms}
              onChange={setLivingRooms}
            />
          </View>
          <NumberField
            label={t('cleanDetails.other_rooms', { defaultValue: 'Other rooms' })}
            value={otherRooms}
            onChange={setOtherRooms}
          />
        </Card>

        <Card>
          <Input
            label={t('cleanDetails.comment_optional', { defaultValue: 'Comment (optional)' })}
            value={comment}
            onChangeText={setComment}
            placeholder={t('cleanDetails.comment_optional', { defaultValue: 'Comment (optional)' })}
            multiline
            numberOfLines={3}
          />
        </Card>

        <Button
          label={
            saving
              ? t('common.please_wait', { defaultValue: 'Saving…' })
              : t('common.submit', { defaultValue: 'Submit amendment' })
          }
          onPress={submit}
          loading={saving}
          disabled={saving}
          size="lg"
        />
      </ScrollView>
    </Screen>
  );
}