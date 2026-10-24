// src/screens/profile/PendingReview.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, AppState, AppStateStatus } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, Card, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';

/**
 * Shown while the cleaner's application is under review, OR while the admin
 * has asked for specific corrections.
 *
 * Data:
 *   - `user.onboardingStatus.onboarding_status.status`        → 'pending' | 'pending_approval' | 'approved' | 'rejected'
 *   - `user.onboardingStatus.onboarding_status.message`       → rejection / reason copy from admin
 *   - `user.onboardingStatus.onboarding_status.comment`       → longer admin comment
 *   - `user.onboardingStatus.onboarding_status.rejected_by`   → admin name
 *   - `user.onboardingStatus.onboarding_status.rejected_at`   → date
 *
 * Actions:
 *   - "Check status"  → refetch onboarding status (dispatch(getOnboardingStatus()))
 *   - "Log out"       → dispatch(user/logout)
 *
 * Auto-refresh:
 *   - on screen focus
 *   - when app returns from background while this screen is focused
 */
export default function PendingReviewScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const onboardingStatus = useSelector(
    (s: RootState) => s.user.onboardingStatus,
  );

  const [refreshing, setRefreshing] = useState(false);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // ── Status → copy mapping ─────────────────────────────────────
  const status = onboardingStatus?.onboarding_status?.status;
  const message = onboardingStatus?.onboarding_status?.message;
  const comment = onboardingStatus?.onboarding_status?.comment;
  const rejectedBy = onboardingStatus?.onboarding_status?.rejected_by;
  const rejectedAt = onboardingStatus?.onboarding_status?.rejected_at;

  const isRejection =
    !!onboardingStatus?.onboarding_status?.bio_data ||
    !!onboardingStatus?.onboarding_status?.document_upload ||
    !!message;

  const isPendingApproval = status === 'pending_approval';

  const headline = isRejection
    ? t('onboarding.application_needs_updates', {
        defaultValue: 'Your application needs updates',
      })
    : isPendingApproval
    ? t('onboarding.pending_review_title', {
        defaultValue: 'Awaiting final approval',
      })
    : t('onboarding.pending_review_title', {
        defaultValue: 'Your application is under review',
      });

  const body = isRejection
    ? comment ||
      t('onboarding.application_needs_updates_body', {
        defaultValue:
          'Our team reviewed your application and flagged a few items that need to be updated before we can continue.',
      })
    : isPendingApproval
    ? t('onboarding.pending_approval_body', {
        defaultValue:
          "Your application passed initial review and is awaiting final approval. We'll email you as soon as there's an update.",
      })
    : t('onboarding.pending_review_body', {
        defaultValue:
          "We're reviewing your documents and training completion. We'll email you as soon as there's an update.",
      });

  const iconColor = isRejection ? colors.danger : colors.primary;
  const iconName = isRejection ? 'alert-circle' : 'clock';

  // ── Refetch onboarding status ─────────────────────────────────
  const checkStatus = useCallback(
    async (silent: boolean) => {
      setRefreshing(true);
      try {
        // TODO: replace with dispatch(getOnboardingStatus()).unwrap()
        //       once the real thunk is wired.
        await new Promise((r) => setTimeout(r, 700));

        // Determine next route based on freshly-fetched status.
        // In the real version, read from store after dispatch resolves.
        const fresh = onboardingStatus;
        if (fresh?.can_access_app) {
          navigation.reset({ index: 0, routes: [{ name: 'dashboard' as never }] });
          return;
        }
        if (
          fresh?.onboarding_status?.bio_data ||
          fresh?.onboarding_status?.document_upload
        ) {
          navigation.navigate('Step3' as never);
          return;
        }
        // Still pending — do nothing
      } finally {
        setRefreshing(false);
      }
    },
    [navigation, onboardingStatus],
  );

  // Refetch when screen regains focus
  useFocusEffect(
    useCallback(() => {
      checkStatus(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  // Refetch when app returns from background while this screen is focused
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        checkStatus(true);
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [checkStatus]);

  const handleLogout = () => {
    // TODO: dispatch(user/logout())
    dispatch({ type: 'user/logout' });
  };

  return (
    <Screen padded scroll={false}>
      <View
        style={{
          flex: 1,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.xl,
          justifyContent: 'center',
        }}
      >
        {/* ── Icon ────────────────────────────────────────── */}
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            alignSelf: 'center',
            backgroundColor: `${iconColor}14`,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.xl,
          }}
        >
          <Feather name={iconName} size={44} color={iconColor} />
        </View>

        {/* ── Headline ────────────────────────────────────── */}
        <Text
          variant="h2"
          align="center"
          style={{ marginBottom: spacing.sm }}
        >
          {headline}
        </Text>

        {/* ── Body ────────────────────────────────────────── */}
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ lineHeight: 24, marginBottom: spacing.lg }}
        >
          {body}
        </Text>

        {/* ── Rejection metadata ──────────────────────────── */}
        {isRejection && (rejectedBy || rejectedAt) && (
          <Card
            style={{
              marginBottom: spacing.md,
              borderColor: `${colors.danger}33`,
              backgroundColor: `${colors.danger}08`,
            }}
          >
            {rejectedBy && (
              <Text variant="bodySmall" color="textSecondary">
                {t('onboarding.rejected_by', {
                  defaultValue: 'Rejected by {{name}}',
                  name: rejectedBy,
                })}
              </Text>
            )}
            {rejectedAt && (
              <Text
                variant="bodySmall"
                color="textSecondary"
                style={{ marginTop: 2 }}
              >
                {t('onboarding.rejected_on', {
                  defaultValue: 'on {{date}}',
                  date: new Date(rejectedAt).toLocaleDateString(),
                })}
              </Text>
            )}
          </Card>
        )}

        {/* ── What happens next (non-rejection) ───────────── */}
        {!isRejection && (
          <Card style={{ marginBottom: spacing.md }}>
            {[
              {
                icon: 'file-text' as const,
                title: t('onboarding.pending.verifyTitle', {
                  defaultValue: 'Document verification',
                }),
                body: t('onboarding.pending.verifyBody', {
                  defaultValue:
                    'Our compliance team confirms each ID and document is valid.',
                }),
              },
              {
                icon: 'shield' as const,
                title: t('onboarding.pending.backgroundTitle', {
                  defaultValue: 'Background check',
                }),
                body: t('onboarding.pending.backgroundBody', {
                  defaultValue:
                    'We review police and vulnerable-sector checks before activation.',
                }),
              },
              {
                icon: 'mail' as const,
                title: t('onboarding.pending.emailTitle', {
                  defaultValue: 'You’ll be emailed',
                }),
                body: t('onboarding.pending.emailBody', {
                  defaultValue:
                    'As soon as your account is approved, you’ll get an email to start taking jobs.',
                }),
              },
            ].map((step, i) => (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  paddingVertical: spacing.sm,
                  gap: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: `${colors.primary}0F`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name={step.icon} size={15} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodySmall" style={{ fontWeight: '600' }}>
                    {step.title}
                  </Text>
                  <Text
                    variant="caption"
                    color="textSecondary"
                    style={{ lineHeight: 18, marginTop: 2 }}
                  >
                    {step.body}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* ── Actions ─────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          <Button
            label={
              refreshing
                ? t('common.please_wait', { defaultValue: 'Checking…' })
                : t('onboarding.check_status', { defaultValue: 'Check status' })
            }
            onPress={() => checkStatus(false)}
            loading={refreshing}
            disabled={refreshing}
            size="lg"
          />
          <Button
            label={t('common.logout', { defaultValue: 'Log out' })}
            variant="ghost"
            onPress={handleLogout}
            disabled={refreshing}
            size="lg"
          />
        </View>
      </View>
    </Screen>
  );
}