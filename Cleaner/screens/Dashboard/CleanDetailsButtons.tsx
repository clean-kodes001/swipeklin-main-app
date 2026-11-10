// Cleaner/components/Dashboard/CleanDetailsButtons.jsx
import React, {useState, useEffect, useMemo} from 'react';
import {StyleSheet, View, Alert, Text} from 'react-native';
import {colors} from '../../config/colors';
import {cancelClean} from '../../store/actions/dashboard/cancelClean';
import {useDispatch, useSelector} from 'react-redux';
import Button from '../../components/Shared/Button';
import {endClean} from '../../store/actions/dashboard/endClean';
import {arrive} from '../../store/actions/dashboard/arrive';
import {start} from '../../store/actions/dashboard/start';
import {rejectWalkthrouh} from '../../store/actions/dashboard/handleRejectWalkthrouh';
import {useNavigation} from '@react-navigation/native';
import {beginWalkThrough} from '../../store/actions/dashboard/beginWalkThrough';
import useGeofence from '../../hooks/useGeofence';
import {postLocationSample} from '../../store/actions/dashboard/postLocationSample';
import {useTranslation} from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

const CleanDetailsButtons = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  // ── Store selectors ─────────────────────────────────────────────────
  const acceptedCleanRequest = useSelector(s => s.user.acceptedCleanRequest);
  const cleanRequestFromStore = useSelector(s => s.user.cleanRequest);
  const photoUploads = useSelector(s => s.user.photoUploads);
  const livePosition = useSelector(s => s.user.livePosition);

  // Unified clean object — works for incoming (status 0) and accepted jobs.
  // Used by `handleAmend` to pre-fill the amend form.
  const data =
    cleanRequestFromStore ??
    acceptedCleanRequest?.clean ??
    acceptedCleanRequest ??
    null;

  // ── Derived photo state ─────────────────────────────────────────────
  const unfinishedPhotos = useMemo(
    () =>
      Object.values(photoUploads || {}).filter(
        e => e.status === 'uploading' || e.status === 'failed',
      ),
    [photoUploads],
  );

  // ── Geofence (Arrive gate) ──────────────────────────────────────────
  const serviceLocation = useMemo(() => {
    const lat = acceptedCleanRequest?.clean?.position?.lat;
    const lng = acceptedCleanRequest?.clean?.position?.lng;
    return lat && lng ? {lat, lng} : null;
  }, [
    acceptedCleanRequest?.clean?.position?.lat,
    acceptedCleanRequest?.clean?.position?.lng,
  ]);

  const {isWithinRange, hasFix} = useGeofence(serviceLocation);

  // ── Unified walk-through state ──────────────────────────────────────
  // The reducer may have written `images_time.start` into any of these:
  //   • cleanRequest.images_time.start             (beginWalkThrough.fulfilled)
  //   • acceptedCleanRequest.clean.images_time.start   (acceptClean / getClean)
  //   • acceptedCleanRequest.images_time.start     (top-level mirror)
  // Reading all three means the button flips on the very first tick after
  // Start Walk-Through — no reload required.
  const walkThroughState =
    cleanRequestFromStore?.images_time?.start ??
    acceptedCleanRequest?.clean?.images_time?.start ??
    acceptedCleanRequest?.images_time?.start ??
    null;

  // ── Handlers ────────────────────────────────────────────────────────
  const confirmEndClean = () => {
    Alert.alert(t('cleanerDashboard.end_clean_confirm'), null, [
      {text: t('common.no'), style: 'default'},
      {
        text: t('common.yes'),
        onPress: () => showImageCapturedAlert('end'),
        style: 'destructive',
      },
    ]);
  };

  const handleEndCleanInit = () => {
    if (unfinishedPhotos.length > 0) {
      Alert.alert(
        t('cleanerDashboard.photos_unfinished_title'),
        t('cleanerDashboard.photos_unfinished_body', {
          count: unfinishedPhotos.length,
        }),
        [
          {text: t('common.cancel'), style: 'cancel'},
          {
            text: t('cleanerDashboard.end_anyway'),
            onPress: () => setTimeout(confirmEndClean, 300),
            style: 'destructive',
          },
        ],
      );
      return;
    }
    confirmEndClean();
  };

  const sampleStatusChange = () => {
    if (!acceptedCleanRequest?.id) return;
    dispatch(
      postLocationSample({
        id: acceptedCleanRequest.id,
        lat: livePosition?.lat ?? null,
        lng: livePosition?.lng ?? null,
        accuracy_m:
          livePosition?.accuracy != null
            ? Math.round(livePosition.accuracy)
            : null,
        source: 'status_change',
      }),
    );
  };

  const handleEndClean = () => {
    sampleStatusChange();
    dispatch(
      endClean({
        payload: {
          id: acceptedCleanRequest?.id,
          status: 7,
          review_rating: 0,
          review_comment: null,
          comments: '',
        },
        navigation,
      }),
    );
  };

  const handleCancelInit = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      {text: t('common.no'), style: 'default'},
      {
        text: t('common.yes'),
        onPress: () => showImageCapturedAlert('cancel'),
        style: 'destructive',
      },
    ]);
  };

  const showImageCapturedAlert = action => {
    setTimeout(() => {
      Alert.alert(t('cleanerDashboard.photo_check_prompt'), null, [
        {text: t('common.no'), style: 'default'},
        {
          text: t('common.yes'),
          onPress: () => (action === 'end' ? handleEndClean() : handleCancel()),
          style: 'destructive',
        },
      ]);
    }, 300);
  };

  const handleCancel = () => {
    dispatch(
      cancelClean({
        payload: {
          id: acceptedCleanRequest?.id,
          status: 5,
          review_rating: 0,
          review_comment: null,
        },
        navigation,
      }),
    );
  };

  const handleStart = () => {
    sampleStatusChange();
    dispatch(
      start({
        payload: {id: acceptedCleanRequest?.id, status: 4},
        navigation,
      }),
    );
  };

  const handleAmend = () => {
    navigation.navigate('amend', {
      id: acceptedCleanRequest?.id,
      status: 10,
      data:
        data?.clean_amend?.status === 1
          ? data?.clean_amend
          : data?.clean_amend_oldest?.status === 1
          ? data?.clean_amend_oldest
          : data,
    });
  };

  const handleCancelAccepted = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      {text: t('common.no'), style: 'default'},
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => {
          dispatch(
            cancelClean({
              payload: {
                id: acceptedCleanRequest?.id,
                status: 2,
                review_rating: 0,
                review_comment: null,
              },
              navigation,
            }),
          );
        },
      },
    ]);
  };

  const handleArrive = () => {
    dispatch(
      arrive({
        payload: {id: acceptedCleanRequest?.id, status: 3},
        navigation,
      }),
    );
  };

  const startWalkThrough = async () => {
    const formData = new FormData();
    formData.append('status', acceptedCleanRequest.status);
    formData.append('images_time', 'start');

    try {
      const res = await dispatch(
        beginWalkThrough({navigation, data: formData, type: 'start'}),
      ).unwrap();

      // Sanity log so a silent failure is visible in the console.
      console.log('[beginWalkThrough] result.images_time =', res?.images_time);
    } catch (err) {
      console.warn('[beginWalkThrough] failed:', err);
      Alert.alert(
        t('common.error'),
        err?.message ?? 'Could not start walk-through.',
      );
    }
  };

  const confirmRejectWalkthrouh = () => {
    dispatch(
      rejectWalkthrouh({
        payload: {id: acceptedCleanRequest?.id, status: 5},
        navigation,
      }),
    );
  };

  const handleRejectWalkthrouh = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      {text: t('common.no'), style: 'default'},
      {
        text: t('common.yes'),
        onPress: () => confirmRejectWalkthrouh(),
        style: 'destructive',
      },
    ]);
  };

  // ── Render by status ────────────────────────────────────────────────
  switch (acceptedCleanRequest?.status) {
    case 10:
    case 9:
    case 8:
    case 7:
    case 6:
    case 5:
    case 2:
      return <></>;

    case 1:
      return (
        <>
          {!isWithinRange && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: hasFix ? '#FFEBEE' : '#EEEEEE',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 20,
                alignSelf: 'flex-start',
              }}>
              <Ionicons
                name="information-circle"
                size={16}
                color={hasFix ? 'red' : '#525354'}
                style={{marginRight: 6}}
              />
              <Text
                fontType={'roboto'}
                style={{fontSize: 12, color: hasFix ? 'red' : '#525354'}}>
                {hasFix
                  ? t('cleanerDashboard.not_within_service_area')
                  : t('cleanerDashboard.locating')}
              </Text>
            </View>
          )}
          <Button
            text={t('cleanerDashboard.arrive')}
            pressed={handleArrive}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.brandGreen,
              borderRadius: 8,
              marginVertical: 8,
            }}
          />
          <Button
            text={t('cleanerDashboard.cancel')}
            pressed={handleCancelAccepted}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.orangeDark,
              borderRadius: 8,
              marginVertical: 8,
            }}
          />
        </>
      );

    case 3:
      return walkThroughState ? (
        <>
          <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <Button
              text={t('cleanerDashboard.start')}
              pressed={handleStart}
              height={52}
              style={{
                width: '47%',
                backgroundColor: colors.brandGreen,
                borderRadius: 8,
                marginVertical: 8,
              }}
            />
            <Button
              text={t('cleanerDashboard.amend')}
              disabled={acceptedCleanRequest?.clean?.amend_count >= 3}
              pressed={handleAmend}
              height={52}
              style={{
                width: '47%',
                backgroundColor: colors.brandPurple,
                borderRadius: 8,
                marginVertical: 8,
              }}
            />
          </View>
          <Button
            text={t('cleanerDashboard.cancel')}
            pressed={handleRejectWalkthrouh}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.orangeDark,
              borderRadius: 8,
              marginVertical: 8,
            }}
          />
        </>
      ) : (
        <>
          <Button
            text={t('cleanerDashboard.start_walk_through')}
            pressed={startWalkThrough}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.brandGreen,
              borderRadius: 8,
              marginVertical: 16,
            }}
          />
          <Button
            text={t('cleanerDashboard.cancel')}
            pressed={handleRejectWalkthrouh}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.orangeDark,
              borderRadius: 8,
              marginVertical: 8,
            }}
          />
        </>
      );

    case 4:
      return (
        <>
          <Button
            text={t('cleanerDashboard.cancel')}
            pressed={handleCancelInit}
            height={52}
            style={{
              width: '100%',
              borderRadius: 8,
              backgroundColor: colors.orangeDark,
              marginVertical: 16,
            }}
          />
          <Button
            text={t('cleanerDashboard.end')}
            pressed={handleEndCleanInit}
            height={52}
            style={{
              width: '100%',
              backgroundColor: colors.brandGreen,
              borderRadius: 8,
              marginVertical: 8,
            }}
          />
        </>
      );

    default:
      return <></>;
  }
};

export default CleanDetailsButtons;

const styles = StyleSheet.create({});