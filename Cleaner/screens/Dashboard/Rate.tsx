// Cleaner/screens/Dashboard/Rate.tsx
import React, {useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  TouchableOpacity,
  View,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {FontAwesome, Feather} from '@expo/vector-icons';
import {useFormik} from 'formik';

import {Screen, Text, Button, Head} from '../../ui';
import {useTheme} from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';
import {formHandler} from '../../utils/formhandler';
import {rateUser} from '../../store/actions/dashboard/rateUser';
import {clearPendingRatings} from '../../store/reducer/userSlice';

const MAX_COMMENT = 280;
const RATING_CAPTIONS = ['', 'Poor', 'Okay', 'Good', 'Great', 'Excellent'];

const Rate: React.FC = () => {
  const {t} = useTranslation();
  const {theme} = useTheme();
  const {colors, spacing, radius} = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<any>();

  const id = route.params?.id;
  const status = route.params?.status;
  const pending = useSelector((s: any) => s.user?.pending);

  // 1-star default so submit is immediately actionable.
  const [ratings, setRatings] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const starScale = useRef(new Animated.Value(1)).current;
  const pulse = () => {
    starScale.setValue(0.9);
    Animated.spring(starScale, {
      toValue: 1,
      friction: 3,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  const setScore = (value: number) => {
    setRatings(value);
    pulse();
  };

  const handleSubmit = async (values: any) => {
    Keyboard.dismiss();
    try {
      await dispatch(
        rateUser({
          payload: {
            id,
            status,
            review_rating: ratings,
            review_comment: values.review_comment,
          },
          navigation,
        }),
      ).unwrap();
      dispatch(clearPendingRatings());
      setSubmitted(true);
      setTimeout(() => {
        if (navigation?.canGoBack?.()) navigation.goBack();
        else navigation.navigate('Home');
      }, 1400);
    } catch {
      // rateUser surfaces errors via toasts; keep the form so the user can retry.
    }
  };

  const form = useFormik<any>({
    initialValues: {review_comment: ''},
    onSubmit: handleSubmit,
  });

  const commentCount = form.values.review_comment?.length ?? 0;
  const caption = RATING_CAPTIONS[ratings] ?? '';

  if (submitted) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xl,
          }}>
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: colors.successSoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.xl,
            }}>
            <Feather name="check" size={56} color={colors.success} />
          </View>
          <Text
            variant="h2"
            weight="bold"
            align="center"
            style={{marginBottom: spacing.sm}}>
            {t('rate.thanks_title', {defaultValue: 'Thanks for your feedback'})}
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            align="center"
            style={{lineHeight: 24, marginBottom: spacing.xl}}>
            {t('rate.thanks_subtitle', {
              defaultValue: 'Your review helps us keep the quality high.',
            })}
          </Text>
          <View style={{flexDirection: 'row', gap: 4, marginBottom: spacing.xl}}>
            {[1, 2, 3, 4, 5].map(i => (
              <FontAwesome
                key={i}
                name="star"
                size={22}
                color={i <= ratings ? '#F8C22E' : colors.border}
              />
            ))}
          </View>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          paddingBottom: spacing.sm,
        }}>
        <Head pageTitle={t('rate.page_title')} type={2} navigation={navigation} />
      </View>

      <Screen padded scroll keyboardAvoiding background="background">
        {/* ── Hero rating card ──────────────────────────────────────── */}
        <View
          style={{
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xl,
            alignItems: 'center',
            marginTop: spacing.sm,
          }}>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
              fontSize: 11,
              marginBottom: spacing.xs,
            }}>
            {t('rate.review_rating_label')}
          </Text>

          <Text
            variant="h1"
            weight="bold"
            style={{
              fontSize: 56,
              lineHeight: 64,
              color: colors.primary,
            }}>
            {ratings}.0
          </Text>

          <Animated.View
            style={{
              flexDirection: 'row',
              gap: 8,
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: spacing.xs,
              transform: [{scale: starScale}],
            }}>
            {[1, 2, 3, 4, 5].map(i => {
              const active = i <= ratings;
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => setScore(i)}
                  activeOpacity={0.7}
                  hitSlop={{top: 10, bottom: 10, left: 8, right: 8}}>
                  <FontAwesome
                    name={active ? 'star' : 'star-o'}
                    size={36}
                    color={active ? '#F8C22E' : colors.border}
                  />
                </TouchableOpacity>
              );
            })}
          </Animated.View>

          <Text
            variant="bodySmall"
            weight="semibold"
            color="primary"
            style={{marginTop: spacing.md, fontSize: 14}}>
            {caption}
          </Text>
        </View>

        {/* ── Comment ───────────────────────────────────────────────── */}
        <View style={{marginTop: spacing.lg}}>
          <TextInputField
            custom
            placeholder={t('rate.add_review_placeholder', {
              defaultValue: 'Share a few words (optional)',
            })}
            {...formHandler('review_comment', form)}
            label={t('rate.review_comments_label', {
              defaultValue: 'Review comments',
            })}
            type="text-area"
            maxLength={MAX_COMMENT}
          />

          {/* Single row: hint (left) — counter (right). No negative margins. */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: spacing.xs,
            }}>
            <Text variant="caption" color="textMuted">
              {t('rate.comment_optional_hint', {
                defaultValue: 'Optional — helps the next customer',
              })}
            </Text>
            <Text variant="caption" color="textMuted">
              {commentCount}/{MAX_COMMENT}
            </Text>
          </View>
        </View>

        {/* ── Submit ────────────────────────────────────────────────── */}
        <Button
          label={
            pending
              ? t('common.loading', {defaultValue: 'Submitting…'})
              : t('rate.submit', {defaultValue: 'Submit rating'})
          }
          disabled={pending}
          loading={pending}
          onPress={() => form.handleSubmit()}
          size="lg"
          fullWidth
          style={{marginTop: spacing.xl, marginBottom: spacing.md}}
        />
      </Screen>
    </Screen>
  );
};

export default Rate;