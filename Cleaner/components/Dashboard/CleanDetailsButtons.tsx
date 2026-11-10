// Cleaner/components/Dashboard/CleanDetailsButtons.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { Button, Text } from '../../ui';
import { useTheme } from '@theme';
import useGeofence from '../../hooks/useGeofence';
import { cancelClean } from '../../store/actions/dashboard/cancelClean';
import { endClean } from '../../store/actions/dashboard/endClean';
import { arrive } from '../../store/actions/dashboard/arrive';
import { start } from '../../store/actions/dashboard/start';
import { beginWalkThrough } from '../../store/actions/dashboard/beginWalkThrough';
import { rejectWalkthrouh } from '../../store/actions/dashboard/handleRejectWalkthrouh';
import { postLocationSample } from '../../store/actions/dashboard/postLocationSample';

const CleanDetailsButtons = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const data = useSelector(state => state.user.cleanRequest);
  const cleanRequest = useSelector(state => state.user.cleanRequest);
  const acceptedCleanRequest = useSelector(state => state.user.acceptedCleanRequest);
  const photoUploads = useSelector(state => state.user.photoUploads);
  const livePosition = useSelector(state => state.user.livePosition);

  const [walkThroughState, setWalkThroughState] = useState(
    cleanRequest?.images_time?.start,
  );
  useEffect(() => {
    setWalkThroughState(cleanRequest?.images_time?.start);
  }, [cleanRequest?.images_time?.start]);

  const unfinishedPhotos = useMemo(
    () =>
      Object.values(photoUploads || {}).filter(
        entry => entry.status === 'uploading' || entry.status === 'failed',
      ),
    [photoUploads],
  );

  const serviceLocation = useMemo(() => {
    const lat = acceptedCleanRequest?.clean?.position?.lat;
    const lng = acceptedCleanRequest?.clean?.position?.lng;
    return lat && lng ? { lat, lng } : null;
  }, [
    acceptedCleanRequest?.clean?.position?.lat,
    acceptedCleanRequest?.clean?.position?.lng,
  ]);

  const { isWithinRange, hasFix } = useGeofence(serviceLocation);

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

  const confirmEndClean = () => {
    Alert.alert(t('cleanerDashboard.end_clean_confirm'), null, [
      { text: t('common.no'), style: 'default' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => showImageCapturedAlert('end'),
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
          { text: t('common.cancel'), style: 'cancel' },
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

  const showImageCapturedAlert = action => {
    setTimeout(() => {
      Alert.alert(t('cleanerDashboard.photo_check_prompt'), null, [
        { text: t('common.no'), style: 'default' },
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

  const handleCancelInit = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      { text: t('common.no'), style: 'default' },
      {
        text: t('common.yes'),
        onPress: () => showImageCapturedAlert('cancel'),
        style: 'destructive',
      },
    ]);
  };

  const handleStart = () => {
    sampleStatusChange();
    dispatch(start({ payload: { id: acceptedCleanRequest?.id, status: 4 }, navigation }));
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
      { text: t('common.no'), style: 'default' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () =>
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
          ),
      },
    ]);
  };

  const handleArrive = () => {
    dispatch(arrive({ payload: { id: acceptedCleanRequest?.id, status: 3 }, navigation }));
  };

  const startWalkThrough = () => {
    const formData = new FormData();
    formData.append('status', acceptedCleanRequest.status);
    formData.append('images_time', 'start');
    dispatch(beginWalkThrough({ navigation, data: formData, type: 'start' }));
  };

  const confirmRejectWalkthrouh = () => {
    dispatch(rejectWalkthrouh({ payload: { id: acceptedCleanRequest?.id, status: 5 }, navigation }));
  };

  const handleRejectWalkthrouh = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      { text: t('common.no'), style: 'default' },
      {
        text: t('common.yes'),
        onPress: confirmRejectWalkthrouh,
        style: 'destructive',
      },
    ]);
  };

  switch (acceptedCleanRequest?.status) {
    case 10:
    case 9:
    case 8:
    case 7:
    case 6:
    case 5:
    case 2:
      return null;
    case 1:
      return (
        <View style={{ gap: 8 }}>
          {!isWithinRange && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: hasFix ? colors.dangerSoft : colors.surfaceMuted,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 20,
                alignSelf: 'flex-start',
              }}
            >
              <Ionicons
                name="information-circle"
                size={16}
                color={hasFix ? colors.danger : colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                variant="caption"
                color={hasFix ? 'danger' : 'textSecondary'}
              >
                {hasFix
                  ? t('cleanerDashboard.not_within_service_area')
                  : t('cleanerDashboard.locating')}
              </Text>
            </View>
          )}
          <Button
            label={t('cleanerDashboard.arrive')}
            onPress={handleArrive}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.success }}
          />
          <Button
            label={t('cleanerDashboard.cancel')}
            onPress={handleCancelAccepted}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.warning }}
          />
        </View>
      );
    case 3:
      return walkThroughState ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button
              label={t('cleanerDashboard.start')}
              onPress={handleStart}
              size="lg"
              style={{ flex: 1, backgroundColor: colors.success }}
            />
            <Button
              label={t('cleanerDashboard.amend')}
              onPress={handleAmend}
              disabled={acceptedCleanRequest?.clean?.amend_count >= 3}
              size="lg"
              style={{ flex: 1, backgroundColor: colors.purple }}
            />
          </View>
          <Button
            label={t('cleanerDashboard.cancel')}
            onPress={handleRejectWalkthrouh}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.warning }}
          />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Button
            label={t('cleanerDashboard.start_walk_through')}
            onPress={startWalkThrough}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.success }}
          />
          <Button
            label={t('cleanerDashboard.cancel')}
            onPress={handleRejectWalkthrouh}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.warning }}
          />
        </View>
      );
    case 4:
      return (
        <View style={{ gap: 8 }}>
          <Button
            label={t('cleanerDashboard.cancel')}
            onPress={handleCancelInit}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.warning }}
          />
          <Button
            label={t('cleanerDashboard.end')}
            onPress={handleEndCleanInit}
            size="lg"
            fullWidth
            style={{ backgroundColor: colors.success }}
          />
        </View>
      );
    default:
      return null;
  }
};

export default CleanDetailsButtons;