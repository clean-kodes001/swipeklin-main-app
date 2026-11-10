// Customer/src/components/ActiveClean/ActiveCleanScreen.tsx
import React, { useCallback, useMemo } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Button, Screen, AppBar, Card, Pill } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';

import SearchStateCard from './SearchStateCard';
import TrackingMap from './TrackingMap';
import CleanerCard from './CleanerCard';
import AmendRequestSheet from './AmendRequestSheet';
import AmendCountDown from './AmendCountDown';

import { retryClean } from '../../state/actions/dashboard/retryClean';
import { contactMe } from '../../state/actions/dashboard/contactMe';
import { getClean } from '../../state/actions/dashboard/getClean';
import { acceptAmend } from '../../state/actions/dashboard/acceptAmend';
import { declineAmend } from '../../state/actions/dashboard/declineAmend';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Translate = (key: string, opts?: { defaultValue?: string }) => string;

const TAG = '[ActiveCleanScreen]';
const log = (...args: any[]) => console.log(TAG, ...args);

const statusLabel = (status: number, t: Translate): string => {
  switch (status) {
    case 0: return t('active_clean.status.searching', { defaultValue: 'Searching' });
    case 1: return t('active_clean.status.on_the_way', { defaultValue: 'On the way' });
    case 2: return t('active_clean.status.rejected', { defaultValue: 'Rejected' });
    case 3: return t('active_clean.status.arrived', { defaultValue: 'Arrived' });
    case 4: return t('active_clean.status.cleaning', { defaultValue: 'Cleaning' });
    case 5:
    case 6:
    case 12: return t('active_clean.status.cancelled', { defaultValue: 'Cancelled' });
    case 7:
    case 10: return t('active_clean.status.completed', { defaultValue: 'Completed' });
    case 8: return t('active_clean.status.no_cleaner_found', { defaultValue: 'No cleaner found' });
    case 9: return t('active_clean.status.declined', { defaultValue: 'Declined' });
    case 11: return t('active_clean.status.amended', { defaultValue: 'Amended' });
    default: return '—';
  }
};

const STATUS_TONE: Record<number, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  0: 'info', 1: 'info', 2: 'danger', 3: 'info', 4: 'warning',
  5: 'danger', 6: 'danger', 7: 'success', 8: 'neutral',
  9: 'danger', 10: 'success', 11: 'info', 12: 'danger',
};

export default function ActiveCleanScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const clean = useSelector((s: RootState) => s.user.clean);
  const cleanAmendPending = clean?.clean_amend?.status === 0;

  const status: number = Number(clean?.clean_cleaners_status ?? 0);
  const isFailed = Number(clean?.status) === 8;
  const activeWorker = clean?.clean_cleaners?.[0];

  const isSearching = status === 0 && !isFailed;
  const showEta = status === 1 || status === 3;

  const heroStatus = useMemo(
    () => ({
      label: statusLabel(isFailed ? 8 : status, t),
      tone: STATUS_TONE[isFailed ? 8 : status] ?? 'info',
    }),
    [status, isFailed, t],
  );

  const handleTryAgain = useCallback(() => {
    if (!clean?.id) {
      log('handleTryAgain: no clean.id — abort');
      return;
    }
    log('handleTryAgain: dispatching retryClean', { cleanId: clean.id });
    dispatch(
      retryClean({
        cleanId: String(clean.id),
        navigation,
        callBack: () => {
          log('handleTryAgain: retry success → getClean()');
          dispatch(getClean());
        },
      }),
    );
  }, [clean?.id, dispatch, navigation]);

  const handleContact = useCallback(() => {
    if (!clean?.id) {
      log('handleContact: no clean.id — abort');
      return;
    }
    log('handleContact: dispatching contactMe', { cleanId: clean.id });
    dispatch(
      contactMe({
        payload: {
          task_type_id: 5,
          reason: 'failed_matching',
          clean_id: String(clean.id),
        },
        callBack: () => {
          log('handleContact: contact success → getClean()');
          dispatch(getClean());
        },
      }),
    );
  }, [clean?.id, dispatch]);

  const handleCancelSearch = useCallback(() => {
    log('handleCancelSearch → navigation.goBack()');
    navigation.goBack();
  }, [navigation]);

  const handleAcceptAmend = useCallback(() => {
    log('handleAcceptAmend');
    dispatch(
      acceptAmend({
        payload: { status: 1, notes: '' },
        callBack: () => dispatch(getClean()),
      }),
    );
  }, [dispatch]);

  const handleDeclineAmend = useCallback(() => {
    log('handleDeclineAmend');
    dispatch(
      declineAmend({
        payload: { status: 2, notes: '' },
        callBack: () => dispatch(getClean()),
      }),
    );
  }, [dispatch]);

  return (
    <Screen padded={false} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md }}>
        <AppBar
          title={t('activeClean.title', { defaultValue: 'Active Clean' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                variant="caption"
                color="textMuted"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  fontSize: 10,
                }}
              >
                {t('active_clean.active_booking', {
                  defaultValue: 'Active booking',
                })}
              </Text>
              <Text variant="h2" style={{ fontSize: 22, marginTop: 2 }}>
                {heroStatus.label}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  marginTop: 4,
                }}
              >
                <Feather name="map-pin" size={11} color={colors.textMuted} />
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{ fontSize: 11 }}
                  numberOfLines={1}
                >
                  {clean?.location ?? '—'}
                </Text>
              </View>
            </View>
            <Pill label={heroStatus.label} tone={heroStatus.tone} />
          </View>
        </Card>

        {showEta && clean?.position && (
          <TrackingMap
            latitude={Number(clean.position.lat)}
            longitude={Number(clean.position.lng)}
            cleanerLat={
              clean?.clean_cleaners?.[0]?.position?.lat != null
                ? Number(clean.clean_cleaners[0].position.lat)
                : undefined
            }
            cleanerLng={
              clean?.clean_cleaners?.[0]?.position?.lng != null
                ? Number(clean.clean_cleaners[0].position.lng)
                : undefined
            }
          />
        )}

        {(isSearching || isFailed) && (
          <SearchStateCard
            onCancel={handleCancelSearch}
            onContact={handleContact}
            onTryAgain={handleTryAgain}
            failed={isFailed}
          />
        )}

        {activeWorker?.user && !isFailed && (
          <CleanerCard
            cleaner={{
              id: String(activeWorker.user.id ?? ''),
              firstName:
                activeWorker.user.first_name ??
                t('active_clean.cleaner_fallback', { defaultValue: 'Cleaner' }),
              lastName: activeWorker.user.last_name ?? '',
              avatar: activeWorker.user.avatar ?? null,
              rating: Number(activeWorker.user.rating ?? 5),
              completedJobs: 0,
            }}
            onChat={() =>
              navigation.navigate('ChatRoom', {
                bookingId: String(clean?.id ?? ''),
              })
            }
          />
        )}

        {cleanAmendPending && (
          <AmendRequestSheet
            visible
            onClose={() => {}}
            originalAmount={Number(clean?.amount ?? 0)}
            amendedAmount={Number(
              clean?.clean_amend?.amount ?? clean?.amount ?? 0,
            )}
            cleanerName={
              clean?.clean_amend?.cleaner?.first_name ??
              t('active_clean.cleaner_fallback', { defaultValue: 'Cleaner' })
            }
            note={clean?.clean_amend?.ammendment_comment}
            onAccept={handleAcceptAmend}
            onDecline={handleDeclineAmend}
          />
        )}

        {cleanAmendPending && <AmendCountDown />}

        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          <Button
            label={t('activeClean.chat', { defaultValue: 'Chat' })}
            onPress={() =>
              navigation.navigate('ChatRoom', {
                bookingId: String(clean?.id ?? ''),
              })
            }
            size="md"
          />
          <Button
            label={t('activeClean.cancel_clean', {
              defaultValue: 'Cancel Cleaning',
            })}
            variant="outline"
            onPress={() => navigation.goBack()}
            size="md"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}