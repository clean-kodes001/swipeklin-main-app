// Cleaner/components/Payments/PaymentItem.tsx
import React from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import Text from '../../components/Shared/Text';
import timeformatter from '../../utils/timeformatter';
import { logHelper } from '../../utils/logHelper';
import { useTheme } from '@theme';

const PaymentItem = ({ item, type }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  const { user } = useSelector(state => state.user);
  const { authenticated: authenticatedData } = useSelector(state => state.data);
  const navigation = useNavigation<any>();

  const handleDisplayImages = currentIndex => {
    const _images = item?.images_link?.map(image => ({ uri: image }));

    navigation.navigate('viewimages', {
      images: _images,
      type: 1,
      startIndex: currentIndex,
    });
  };

  const renderImages = (uri, index) => (
    <Pressable key={index} onPress={() => handleDisplayImages(index)}>
      <Image source={{ uri }} style={{ width: 90, height: 70 }} />
    </Pressable>
  );

  const paymentType = (payment_type = null) => {
    return (
      {
        credit: { type: 'Payment', color: colors.successSoft ?? '#d1e7dd' },
        debit: { type: 'Payment', color: colors.successSoft ?? '#d1e7dd' },
        refund: { type: 'Refund', color: colors.warningSoft ?? '#fff3cd' },
        penalty: { type: 'Penalty Fee', color: colors.dangerSoft ?? '#f8d7da' },
      }[payment_type] ?? { type: 'Payment', color: colors.successSoft ?? '#d1e7dd' }
    );
  };

  const paymentStatus = (status = null) => {
    // `written_off` means the backend gave up collecting — nothing is coming out of the
    // customer's account. It used to fall through to the 'Pending' default, which reads as
    // the exact opposite (BUG-019), so it gets a neutral grey rather than the amber that
    // signals money in flight.
    const known = {
      paid: { type: 'Paid', color: colors.successSoft ?? '#d1e7dd' },
      pending: { type: 'Pending', color: colors.warningSoft ?? '#fff3cd' },
      failed: { type: 'Failed', color: colors.dangerSoft ?? '#f8d7da' },
      cancelled: { type: 'Cancelled', color: colors.dangerSoft ?? '#f8d7da' },
      written_off: { type: 'Written Off', color: colors.neutralSoft ?? '#e2e3e5' },
      // Amber, NOT the grey used for written_off: money IS still expected to leave the
      // customer's account here, so it must not read like the abandoned case.
      outstanding: { type: 'Unpaid', color: colors.warningSoft ?? '#fff3cd' },
    }[status];

    if (!known && status) {
      logHelper(status, 'PaymentItem: unmapped payment status');
    }

    return known ?? { type: 'Pending', color: colors.warningSoft ?? '#fff3cd' };
  };

  return (
    <Pressable
      disabled={type ? true : false}
      onPress={() => {
        // navigation.navigate('paymentdetails', { item });
      }}
      style={{
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        height: 120,
        backgroundColor: colors.surfaceMuted ?? 'rgba(244,246,249,255)',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginTop: 12,
      }}
    >
      <View style={{ display: 'flex', flex: 1, gap: 12 }}>
        <View>
          {/* Row 1: id + payment_type badge */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-start',
              alignItems: 'center',
            }}
          >
            <Text
              numberOfLines={!type ? 1 : undefined}
              fontType="roboto"
              semibold
              color="textPrimary"
              style={{ fontSize: 12, marginBottom: 4 }}
            >
              {item?.id}
            </Text>

            <View
              style={{
                backgroundColor: paymentType(item?.payment_type)?.color,
                padding: 4,
                paddingHorizontal: 8,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 8,
                marginHorizontal: 10,
              }}
            >
              <Text
                fontType="roboto"
                color="textPrimary"
                style={{ width: 'auto', fontSize: 12 }}
              >
                {paymentType(item?.payment_type)?.type}
              </Text>
            </View>
          </View>

          {/* Row 2: amount + status badge */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-start',
              alignItems: 'center',
            }}
          >
            <Text
              numberOfLines={!type ? 1 : undefined}
              fontType="roboto"
              bold
              style={{
                fontSize: 16,
                color: colors.primary,
                marginBottom: 4,
              }}
            >
              {`${item?.country?.currency} ${Number(item?.amount).toFixed(2)}`}
            </Text>

            <View
              style={{
                backgroundColor: paymentStatus(item?.status)?.color,
                padding: 2,
                paddingHorizontal: 8,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 4,
                marginHorizontal: 10,
              }}
            >
              <Text
                fontType="roboto"
                color="textPrimary"
                style={{ width: 'auto', fontSize: 10 }}
              >
                {paymentStatus(item?.status)?.type}
              </Text>
            </View>
          </View>

          {/* Row 3: date */}
          <Text
            numberOfLines={!type ? 1 : undefined}
            fontType="roboto"
            color="textMuted"
            style={{ fontSize: 14, marginBottom: 4 }}
          >
            {timeformatter(item?.created_at)}
          </Text>
        </View>
      </View>

      {!type ? (
        <MaterialCommunityIcons
          name="finance"
          color={colors.primary}
          size={30}
        />
      ) : null}
    </Pressable>
  );
};

export default PaymentItem;

const styles = StyleSheet.create({
  DetailsPairInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});