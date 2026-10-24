// src/screens/dashboard/Rate.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';
import { FontAwesome } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Input, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import { rateUser } from '../../state/actions/dashboard';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';

type Nav = NativeStackNavigationProp<MainStackParamList, 'Rate'>;
type Route = RouteProp<MainStackParamList, 'Rate'>;

export default function RateScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const { id, status } = route.params;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (rating === 0) return;
    setSaving(true);
    await dispatch(
      rateUser({ id, status, review_rating: rating, review_comment: comment }),
    );
    setSaving(false);
    navigation.navigate('Tabs');
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.review', { defaultValue: 'Rate customer' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <Text variant="body" color="textSecondary" align="center" style={{ marginBottom: spacing.md }}>
            {t('history.review', { defaultValue: 'How was your experience with this customer?' })}
          </Text>

          <Text variant="h1" align="center" style={{ marginBottom: spacing.md }}>
            {rating}.0
          </Text>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity key={i} onPress={() => setRating(i)} hitSlop={6}>
                <FontAwesome
                  name={i <= rating ? 'star' : 'star-o'}
                  size={36}
                  color="#F8C22E"
                />
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card>
          <Input
            label={t('history.notes', { defaultValue: 'Comments (optional)' })}
            value={comment}
            onChangeText={setComment}
            placeholder={t('history.notes', { defaultValue: 'Tell us more…' })}
            multiline
            numberOfLines={4}
          />
        </Card>

        <Button
          label={
            saving
              ? t('common.please_wait', { defaultValue: 'Saving…' })
              : t('common.submit', { defaultValue: 'Submit rating' })
          }
          onPress={submit}
          loading={saving}
          disabled={rating === 0 || saving}
          size="lg"
        />
      </ScrollView>
    </Screen>
  );
}