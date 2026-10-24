// src/components/Rating/RatingScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Input, Screen, AppBar, Card } from '../../ui';
import { mockActiveClean } from '../../domain/mocks/mockActiveClean';
import type { MainStackParamList } from '../../navigation/types';

import StarPicker from './StarPicker';
import TipSheet from './TipSheet';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'Rating'>;

export default function RatingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [tipOpen, setTipOpen] = useState(false);

  const submit = () => {
    setTipOpen(true);
  };

  const finish = () => {
    setTipOpen(false);
    navigation.navigate('Tabs' as any);
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={t('rating.title')} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <Text variant="bodySmall" color="textSecondary" align="center" style={{ marginBottom: spacing.md }}>
            {t('rating.subtitle', { name: 'Marie' })}
          </Text>
          <Text variant="h1" align="center" style={{ marginBottom: spacing.md }}>
            {rating}.0
          </Text>
          <StarPicker value={rating} onChange={setRating} />
        </Card>

        <Input
          label={t('rating.comment_label')}
          placeholder={t('rating.comment_placeholder')}
          value={comment}
          onChangeText={setComment}
          multiline
          style={undefined}
        />

        <Button
          label={t('rating.submit')}
          onPress={submit}
          disabled={rating === 0}
          size="lg"
        />
      </ScrollView>

      <TipSheet
        visible={tipOpen}
        baseAmount={mockActiveClean.totalAmount}
        currency={mockActiveClean.currency}
        onClose={() => setTipOpen(false)}
        onSubmit={finish}
      />
    </Screen>
  );
}