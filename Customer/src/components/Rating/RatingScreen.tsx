// Customer/src/components/Rating/RatingScreen.tsx
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Input } from '@ui';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { rateCleaner } from '../../state/actions/dashboard/rateCleaner';
import { clearPendingRatings } from '../../state/slices/userSlice';
import { processError } from '../../lib/feedback/processError';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'Rating'>;

const RATING_LABELS = ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

function StarRow({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  const { theme } = useTheme();
  const { colors } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 14,
        marginBottom: 24,
      }}
    >
      {[1, 2, 3, 4, 5].map(i => {
        const active = i <= value;
        return (
          <TouchableOpacity
            key={i}
            onPress={() => onChange(i)}
            activeOpacity={0.6}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          >
            <MaterialCommunityIcons
              name="star"
              size={38}
              color={active ? '#F8C22E' : colors.textMuted}
              style={{ opacity: active ? 1 : 0.35 }}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function RatingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, typography } = theme as any;

  const { pendingRating, clean } = useSelector((s: RootState) => s.user);

  const font = {
    regular: typography?.fontFamilyRegular ?? typography?.fontFamily ?? undefined,
    medium: typography?.fontFamilyMedium ?? typography?.fontFamily ?? undefined,
  };

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const ratingLabel = RATING_LABELS[rating - 1] ?? '';
  const canSubmit = rating > 0 && !submitting;

  const cleanId: string = String(
    route.params?.bookingId ?? pendingRating ?? clean?.id ?? '',
  );

  const cleanerName =
    (clean as any)?.clean_cleaners?.[0]?.user?.first_name ?? 'your cleaner';

  const handleSubmit = async () => {
    if (!canSubmit || !cleanId) return;
    setSubmitting(true);
    try {
      // Rating only. The tip was captured on the previous screen (TipModal)
      // via a separate `tipCleaner` dispatch. Do NOT dispatch tipCleaner
      // here — it would double-charge the customer.
      await dispatch(
        rateCleaner({
          payload: {
            id: cleanId,
            status: 7,
            review_rating: rating,
            review_comment: comment.trim(),
            comments: comment.trim(),
          },
          cb: () => {},
        }),
      ).unwrap();

      dispatch(clearPendingRatings());
      navigation.navigate('Tabs' as any, { screen: 'Home' } as any);
    } catch (err) {
      processError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <TouchableOpacity
          onPress={() => {
            dispatch(clearPendingRatings());
            navigation.goBack();
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text
          style={{
            fontFamily: 'poppins-semibold',
            fontSize: 17,
            color: colors.textPrimary,
            flex: 1,
          }}
        >
          Rate Cleaner
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: 13,
                color: colors.textMuted,
                marginBottom: 12,
              }}
            >
              How was {cleanerName}'s clean?
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text
                style={{
                  fontFamily: font.regular,
                  fontSize: 64,
                  fontWeight: '300',
                  letterSpacing: -1,
                  lineHeight: 68,
                  color: colors.textPrimary,
                }}
              >
                {rating}
              </Text>
              <Text
                style={{
                  fontFamily: font.regular,
                  fontSize: 18,
                  fontWeight: '300',
                  color: colors.textMuted,
                  marginLeft: 4,
                }}
              >
                / 5
              </Text>
            </View>

            <Text
              style={{
                fontFamily: font.medium,
                fontSize: 12,
                letterSpacing: 0.3,
                color: colors.textSecondary,
                marginTop: 4,
                height: 16,
              }}
            >
              {ratingLabel}
            </Text>
          </View>

          <StarRow value={rating} onChange={setRating} />

          <View
            style={{
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              paddingBottom: 4,
              marginBottom: spacing.xl,
            }}
          >
            <Input
              value={comment}
              onChangeText={setComment}
              placeholder="Add a note (optional)"
              placeholderTextColor={colors.textMuted}
              multiline
              style={{
                fontFamily: font.regular,
                borderWidth: 0,
                paddingHorizontal: 0,
                paddingVertical: 8,
                minHeight: 60,
                fontSize: 15,
                color: colors.textPrimary,
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + spacing.sm,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
          backgroundColor: colors.surface,
        }}
      >
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={!canSubmit}
          activeOpacity={0.85}
          style={{
            height: 52,
            borderRadius: 12,
            backgroundColor: canSubmit
              ? colors.primary
              : colors.surfaceMuted ?? '#F3F4F6',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              style={{
                fontFamily: 'poppins-bold',
                fontSize: 15,
                letterSpacing: 0.3,
                color: canSubmit ? '#FFFFFF' : colors.textMuted,
              }}
            >
              Submit rating
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}