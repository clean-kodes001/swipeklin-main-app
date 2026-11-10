// Cleaner/components/Dashboard/BlockingRequestModal.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import ImageView from 'react-native-image-viewing';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Text, Button } from '../../ui';
import { useTheme } from '@theme';
import { acceptClean } from '../../store/actions/dashboard/acceptClean';
import { rejectClean } from '../../store/actions/dashboard/rejectClean';
import timeformatter, {  calcTime } from '../../utils/timeformatter';

const TIMEOUT_SECONDS = 30;
const { height: SCREEN_H } = Dimensions.get('window');

const DetailCell = ({ label, value }) => {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 4, flex: 1, minWidth: 130 }}>
      <Text variant="caption" color="textSecondary">{label}</Text>
      <Text variant="body" weight="semibold">{value ?? '—'}</Text>
    </View>
  );
};

const BlockingRequestModal = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const dispatch = useDispatch();

  const cleanRequest = useSelector(s => s.user.cleanRequest);
  const acceptedCleanRequest = useSelector(s => s.user.acceptedCleanRequest);
  const pending = useSelector(s => s.user.pending);

  const [secondsLeft, setSecondsLeft] = useState(TIMEOUT_SECONDS);
  const [actionTaken, setActionTaken] = useState(false);
  const [avatarVisible, setAvatarVisible] = useState(false);
  const intervalRef = useRef(null);

  const visible = !!cleanRequest && !acceptedCleanRequest;

  useEffect(() => {
    if (!visible) {
      setActionTaken(false);
      return;
    }
    setSecondsLeft(TIMEOUT_SECONDS);
    setActionTaken(false);
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [cleanRequest?.id, visible]);

  const handleAccept = () => {
    setActionTaken(true);
    clearInterval(intervalRef.current);
    dispatch(acceptClean({ payload: { id: cleanRequest?.id, status: 1 }, navigation: null }));
  };

  const showRejectAlert = () => {
    Alert.alert(t('cleanerDashboard.cancel_clean_confirm'), null, [
      { text: t('common.no'), style: 'cancel' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => {
          setActionTaken(true);
          clearInterval(intervalRef.current);
          dispatch(rejectClean({ payload: { id: cleanRequest?.id, status: 2 }, navigation: null }));
        },
      },
    ]);
  };

  const handleAddressPress = () => {
    const address = cleanData?.location ?? '';
    if (!address) return;
    const query = encodeURIComponent(address);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`),
    );
  };

  const nestedClean = cleanRequest?.clean;
  const cleanData = nestedClean ?? cleanRequest;
  const formattedCleanData =
    cleanData?.clean_amend?.status === 1
      ? cleanData.clean_amend
      : cleanData?.clean_amend_oldest?.status === 1
      ? cleanData.clean_amend_oldest
      : cleanData;

  const customerUser = nestedClean?.user ?? cleanRequest?.user ?? null;
  const location = cleanData?.location ?? '';
  const createdAt = cleanData?.created_at ?? null;
  const secStr = secondsLeft < 10 ? `0${secondsLeft}` : `${secondsLeft}`;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        hardwareAccelerated
      >
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 18, paddingBottom: 40 }}
            >
              <Text variant="h3" align="center">
                {t('cleanerDashboard.you_have_cleaning_request')}
              </Text>

              <View style={[styles.detailsItem, { borderTopWidth: 0, gap: 8 }]}>
                {customerUser ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => customerUser?.avatar && setAvatarVisible(true)}
                      activeOpacity={0.8}
                    >
                      <Image
                        style={{
                          height: 60,
                          width: 60,
                          borderRadius: 30,
                          backgroundColor: colors.surfaceMuted,
                        }}
                        source={
                          customerUser?.avatar
                            ? { uri: customerUser.avatar }
                            : require('../../../assets/media/images/cleaning.png')
                        }
                      />
                    </TouchableOpacity>
                    <View style={{ gap: 4, flex: 1 }}>
                      <Text variant="caption" color="textSecondary">
                        {t('cleanerDashboard.customer_name')}
                      </Text>
                      <Text variant="body" weight="semibold" capitalized>
                        {customerUser?.first_name ?? customerUser?.name ?? 'Customer'}
                      </Text>
                      {customerUser?.rating ? (
                        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                          {[1, 2, 3, 4, 5].map(i => (
                            <Feather
                              key={i}
                              name="star"
                              size={14}
                              color={i <= customerUser.rating ? '#F8C22E' : colors.border}
                            />
                          ))}
                          <Text variant="body" weight="bold">{customerUser.rating}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                <Text variant="caption" color="textSecondary">
                  {t('cleanerDashboard.cleaning_location_address')}
                </Text>
                <TouchableOpacity onPress={handleAddressPress} activeOpacity={0.7}>
                  <Text variant="body" weight="semibold" style={{ textDecorationLine: 'underline' }}>
                    {location}
                  </Text>
                </TouchableOpacity>

                {createdAt ? (
                  <Text variant="caption" color="textSecondary">{timeformatter(createdAt)}</Text>
                ) : null}

                {!actionTaken ? (
                  <Text variant="caption" color="textSecondary">
                    {t('cleanDetails.time_remaining')}{' '}
                    <Text
                      variant="body"
                      weight="semibold"
                      color={secondsLeft <= 10 ? 'danger' : 'textPrimary'}
                    >
                      {`00:${secStr}`}
                    </Text>
                  </Text>
                ) : null}
              </View>

              {actionTaken || pending ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 20 }} />
              ) : (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Button
                    label={t('cleanerDashboard.accept')}
                    onPress={handleAccept}
                    size="lg"
                    style={{ flex: 1, backgroundColor: colors.success }}
                  />
                  <Button
                    label={t('cleanerDashboard.reject')}
                    onPress={showRejectAlert}
                    size="lg"
                    style={{ flex: 1, backgroundColor: colors.danger }}
                  />
                </View>
              )}

              <View style={[styles.detailsItem, styles.detailsItemQuantity]}>
                <DetailCell label={t('cleanerDashboard.type_of_cleaning')} value={cleanData?.clean_type?.name} />
                <DetailCell label={t('cleanerDashboard.no_of_cleaners')} value={cleanData?.cleaners} />
                <DetailCell
                  label={t('cleanerDashboard.estimated_pay')}
                  value={`${cleanData?.country?.currency ?? 'CAD $'} ${Number(
                    cleanData?.estimated_clean_duration_amount ?? 0,
                  ).toFixed(2)}`}
                />
                <DetailCell label={t('cleanerDashboard.estimated_time')} value={calcTime(formattedCleanData?.duration)} />
              </View>

              <View style={[styles.detailsItem, styles.detailsItemQuantity]}>
                <DetailCell label={t('cleanDetails.bedrooms')} value={formattedCleanData?.bedrooms} />
                <DetailCell label={t('cleanDetails.washrooms')} value={formattedCleanData?.washrooms} />
                <DetailCell label={t('cleanDetails.kitchens')} value={formattedCleanData?.kitchens} />
                <DetailCell label={t('cleanDetails.other_rooms')} value={formattedCleanData?.otherrooms} />
                <DetailCell label={t('cleanDetails.living_family_rooms')} value={formattedCleanData?.livingrooms} />
                <DetailCell label={t('cleanDetails.dinning_rooms')} value={formattedCleanData?.dinningrooms} />
                <DetailCell label={t('cleanDetails.laundry_rooms')} value={formattedCleanData?.laundryrooms} />
                <DetailCell label={t('cleanDetails.office_den_rooms')} value={formattedCleanData?.officerooms} />
              </View>

              <View style={[styles.detailsItem, styles.detailsItemQuantity]}>
                <View style={{ width: '100%' }}>
                  <Text variant="bodySmall" weight="bold">{t('cleanDetails.extras_header')}</Text>
                </View>
                <DetailCell label={t('cleanDetails.refrigerator')} value={formattedCleanData?.extras?.refridgerator} />
                <DetailCell label={t('cleanDetails.stove')} value={formattedCleanData?.extras?.stove} />
                <DetailCell label={t('cleanDetails.dish_washer')} value={formattedCleanData?.extras?.dish_washer} />
                <DetailCell label={t('cleanDetails.microwave')} value={formattedCleanData?.extras?.microwave} />
              </View>

              <View style={styles.detailsItem}>
                <DetailCell label={t('cleanerDashboard.note')} value={formattedCleanData?.notes} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ImageView
        images={[{ uri: customerUser?.avatar }]}
        imageIndex={0}
        visible={avatarVisible}
        onRequestClose={() => setAvatarVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    height: SCREEN_H * 0.75,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  detailsItem: {
    gap: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
  },
  detailsItemQuantity: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 12,
  },
});

export default BlockingRequestModal;