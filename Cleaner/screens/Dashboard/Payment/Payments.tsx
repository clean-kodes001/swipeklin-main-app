// Cleaner/screens/Dashboard/Payment/Payments.tsx
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../../ui';
import { useTheme } from '@theme';
import CustomScrollView from '../../../components/Shared/CustomScrollView';
import EmptyState from '../../../ui/EmptyState';
import PaymentItem from '../../../components/Payment/PaymentItem';
import { getPayment } from '../../../store/actions/payment/getPayment';
import { handleViewMore } from '../../../utils/viewMore';

const Payments: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const { payments, paymentData, pending, allPending } = useSelector(
    (s: any) => s.payment,
  );

  const [list, setList] = useState<any[]>([]);
  const [lastViewedList, setLastViewedList] = useState<any[]>([]);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [prevPage, setPrevPage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (payments?.data?.length > 0) {
        setList(paymentData);
        setLastViewedList(paymentData);
        setNextPage(payments?.next_page_url ?? null);
        setPrevPage(payments?.prev_page_url ?? null);
      }
    }, [paymentData, payments]),
  );

  useFocusEffect(
    useCallback(() => {
      dispatch(getPayment());
    }, [dispatch]),
  );

  const handleRefresh = () => dispatch(getPayment());

  return (
    <Screen edges={['top']}>
      <View style={{ padding: 12, flex: 1 }}>
        <View
          style={{
            paddingVertical: 12,
            alignItems: 'center',
            width: '100%',
            marginVertical: 8,
          }}
        >
          <Text variant="h3">{t('dashboard.tab_payments')}</Text>
        </View>

        {allPending ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : !paymentData || paymentData.length < 1 ? (
          <EmptyState text={t('payment.no_payments')} icon="credit-card" />
        ) : (
          <CustomScrollView
            canRefresh={!pending && !allPending}
            onRefresh={handleRefresh}
            styles={{ paddingBottom: 80 }}
          >
            {[...list].map((item, index) => (
              <PaymentItem key={index} item={item} type="payment" />
            ))}
            {nextPage ? (
              <View style={{ alignItems: 'center', marginTop: 12 }}>
                <Button
                  label={t('common.more')}
                  loading={pending}
                  disabled={pending}
                  onPress={() =>
                    handleViewMore({
                      dispatch,
                      pageUrl: nextPage,
                      distructurer: 'payments',
                      setNextPage,
                      setPrevPage,
                      setPage: setList,
                      setLastViewedList,
                    })
                  }
                  variant="outline"
                  size="md"
                />
              </View>
            ) : null}
          </CustomScrollView>
        )}
      </View>
    </Screen>
  );
};

export default Payments;