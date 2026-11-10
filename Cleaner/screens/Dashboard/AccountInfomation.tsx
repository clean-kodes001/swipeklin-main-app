// Cleaner/screens/Dashboard/AccountInfomation.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { Screen, Text, Button, Head } from '../../ui';
import { useTheme } from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';

import { formHandler } from '../../utils/formhandler';
import { _accountSchema } from '../../utils/validationSchemas';

import { addPaymentAccount } from '../../store/actions/profile/addPaymentAccount';
import { getPaymentAccount } from '../../store/actions/profile/getPaymentAccount';
import { deletePaymentAccount } from '../../store/actions/profile/deletePaymentAccount';
import { setDefaultPaymentAccount } from '../../store/actions/profile/setDefaultPaymentAccount';

import { Client } from '../../config/client';
import { showToast } from '../../utils/showToast';

// ─────────────────────────────────────────────────────────────────────────────
// Bank card — self-contained, no external asset needed
// ─────────────────────────────────────────────────────────────────────────────
const BankCard: React.FC<{
  account: any;
  isDefault: boolean;
  isOnly: boolean;
  loadingAction: boolean;
  colors: any;
  radius: any;
  onSetDefault: () => void;
  onDelete: () => void;
}> = ({
  account,
  isDefault,
  isOnly,
  loadingAction,
  colors,
  radius,
  onSetDefault,
  onDelete,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const holder =
    account?.account_holder_name ?? account?.bank_name ?? 'Bank account';
  const bank = account?.bank_name ?? '';
  const last4 = account?.last4 ?? '----';

  return (
    <View style={{ position: 'relative' }}>
      <View
        style={{
          borderRadius: radius.lg,
          overflow: 'hidden',
          backgroundColor: '#1E293B',
          // Soft drop shadow, subtle enough not to look like a UI control
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.22,
          shadowRadius: 16,
          elevation: 6,
        }}>
        {/* Gradient-ish background from semi-transparent overlays */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -60,
            right: -60,
            width: 200,
            height: 200,
            borderRadius: 100,
            backgroundColor: '#3B82F6',
            opacity: 0.35,
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: -80,
            left: -40,
            width: 220,
            height: 220,
            borderRadius: 110,
            backgroundColor: '#10B981',
            opacity: 0.22,
          }}
        />

        <View style={{ padding: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}>
            <View style={{ flex: 1 }}>
              <Text
                variant="caption"
                style={{ color: 'rgba(255,255,255,0.55)', fontSize: 10.5 }}>
                ACCOUNT HOLDER
              </Text>
              <Text
                variant="body"
                weight="semibold"
                numberOfLines={1}
                style={{ color: '#FFFFFF', fontSize: 16, marginTop: 2 }}>
                {holder}
              </Text>
              {bank ? (
                <Text
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    color: 'rgba(255,255,255,0.7)',
                    marginTop: 2,
                    fontSize: 11.5,
                  }}>
                  {bank}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => setMenuOpen(o => !o)}
              hitSlop={10}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {loadingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialCommunityIcons
                  name="dots-horizontal"
                  size={18}
                  color="#FFFFFF"
                />
              )}
            </TouchableOpacity>
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginTop: 26,
            }}>
            <View>
              <Text
                variant="caption"
                style={{ color: 'rgba(255,255,255,0.55)', fontSize: 10.5 }}>
                ACCOUNT NUMBER
              </Text>
              <Text
                weight="semibold"
                style={{
                  color: '#FFFFFF',
                  fontSize: 16,
                  letterSpacing: 2,
                  marginTop: 2,
                }}>
                •••• •••• {last4}
              </Text>
            </View>
            {isDefault ? (
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                }}>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: '700',
                    letterSpacing: 0.6,
                  }}>
                  DEFAULT
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {menuOpen ? (
        <>
          <Pressable
            onPress={() => setMenuOpen(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 10,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: 52,
              right: 8,
              zIndex: 20,
              minWidth: 170,
              borderRadius: radius.md,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              paddingVertical: 6,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 6 },
              elevation: 8,
            }}>
            {!isDefault ? (
              <TouchableOpacity
                onPress={() => {
                  setMenuOpen(false);
                  onSetDefault();
                }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}>
                <Feather
                  name="star"
                  size={14}
                  color={colors.textSecondary}
                />
                <Text variant="bodySmall" weight="medium">
                  Set as default
                </Text>
              </TouchableOpacity>
            ) : null}
            {!isOnly ? (
              <TouchableOpacity
                onPress={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}>
                <Feather name="trash-2" size={14} color={colors.danger} />
                <Text variant="bodySmall" weight="medium" color="danger">
                  Remove
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Content
// ─────────────────────────────────────────────────────────────────────────────
const AccountInfomationContent: React.FC<{
  navigation: any;
  user: any;
  payment: any;
  bankAccounts: any[];
}> = ({ navigation, user, payment, bankAccounts }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const dispatch = useDispatch<any>();
  const stripe = useStripe();

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stripeLinkSending, setStripeLinkSending] = useState(false);
  const [stripeLinkSent, setStripeLinkSent] = useState(false);
  const [actionOnId, setActionOnId] = useState<string | null>(null);

  const [showAccountEdit, setShowAccountEdit] = useState(
    bankAccounts.length === 0,
  );

  // Keep the form visible in sync with the accounts list
  useEffect(() => {
    setShowAccountEdit(bankAccounts.length === 0);
  }, [bankAccounts.length]);

  // ── Prefill holder name from the user's profile ──────────────────────
  const prefilledHolderName = useMemo(() => {
    const full =
      (user?.name && String(user.name).trim()) ||
      `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim();
    return full || '';
  }, [user?.name, user?.first_name, user?.last_name]);

  // ── Stripe requirements banner ───────────────────────────────────────
  const requirements = payment?.account?.requirements;
  const currentlyDue = Array.isArray(requirements?.currently_due)
    ? requirements.currently_due
    : [];
  const needsStripeUpdate =
    !!payment?.account &&
    (payment.account.payouts_enabled === false ||
      currentlyDue.length > 0 ||
      !!requirements?.disabled_reason);

  const disabledReason = requirements?.disabled_reason;
  const isRejected = disabledReason?.startsWith?.('rejected');

  const bannerBg = isRejected ? colors.dangerSoft : colors.warningSoft;
  const bannerFg = isRejected ? colors.danger : colors.warning;
  const bannerIcon = isRejected ? 'alert-triangle' : 'clock';
  const bannerMessage = needsStripeUpdate
    ? isRejected
      ? t('accounts.stripe_update_needed')
      : t('accounts.stripe_under_review')
    : null;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await dispatch(getPaymentAccount());
      if (result?.meta?.requestStatus === 'rejected') {
        showToast({
          type: 0,
          message:
            result?.payload?.message ||
            result?.error?.message ||
            'Unable to refresh payment details.',
        });
      }
    } catch (error: any) {
      showToast({
        type: 0,
        message: error?.message || 'Unable to refresh payment details.',
      });
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  const emailStripeUpdateLink = async () => {
    if (stripeLinkSending) return;
    setStripeLinkSending(true);
    setStripeLinkSent(false);
    try {
      const response = await Client({
        method: 'POST',
        path: 'stripe/account-update-link/email',
        data: {},
        processError: false,
      });
      if (response?.data?.status === 'success') {
        setStripeLinkSent(true);
        showToast({
          type: 1,
          message: response?.data?.message || 'Check your email.',
        });
      } else {
        showToast({
          type: 0,
          message:
            response?.data?.message ||
            response?.data?.error ||
            'Unable to send.',
        });
      }
    } catch (error: any) {
      showToast({
        type: 0,
        message:
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          'Unable to send.',
      });
    } finally {
      setStripeLinkSending(false);
    }
  };

  const createToken = stripe?.createToken;

  const form = useFormik<any>({
    initialValues: {
      account_holder_name: prefilledHolderName,
      account_number: '',
      transit_code: '',
      institution_number: '',
    },
    validationSchema: _accountSchema,
    enableReinitialize: true,
    onSubmit: async values => {
      if (!createToken) {
        showToast({
          type: 0,
          message: t('common.stripe_not_initialized'),
        });
        return;
      }
      setLoading(true);
      try {
        const response = await createToken({
          type: 'BankAccount',
          accountNumber: values.account_number,
          routingNumber: `${values.transit_code}-${values.institution_number}`,
          accountHolderName: values.account_holder_name,
          accountHolderType: 'Individual',
          currency: 'cad',
          country: 'CA',
        });
        if (response?.error) {
          showToast({
            type: 0,
            message: response.error.localizedMessage,
          });
          return;
        }
        if (response?.token?.id) {
          dispatch(
            addPaymentAccount({
              data: { type: 'bank', payout_method_id: response.token.id },
              cb: (ok: boolean) => {
                if (ok !== false) setShowAccountEdit(false);
                form.resetForm();
              },
            }),
          );
        } else {
          showToast({
            type: 0,
            message: 'Unable to create bank account token.',
          });
        }
      } catch (error: any) {
        showToast({
          type: 0,
          message: error?.message || String(error),
        });
      } finally {
        setLoading(false);
      }
    },
  });

  const handleSetDefault = (id: string) => {
    setActionOnId(id);
    dispatch(
      setDefaultPaymentAccount({ id, cb: () => setActionOnId(null) }),
    );
  };

  const handleDelete = (id: string, last4?: string) => {
    Alert.alert(
      t('accounts.delete_bank_account_title'),
      `${t('accounts.delete_bank_account_message')} ${last4 ?? '----'}${
        t('accounts.delete_bank_account_suffix')
      }`,
      [
        { text: t('accounts.cancel_button'), style: 'cancel' },
        {
          text: t('accounts.delete'),
          style: 'destructive',
          onPress: () => {
            setActionOnId(id);
            dispatch(
              deletePaymentAccount({ id, cb: () => setActionOnId(null) }),
            );
          },
        },
      ],
    );
  };

  // ── Render ───────────────────────────────────────────────────────────
  return (
    <Screen edges={['top', 'bottom']} padded={false}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          backgroundColor: colors.background,
        }}>
        <Head
          pageTitle={t('accounts.payout_details')}
          type={2}
          navigation={navigation}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }>
        {/* ── Stripe requirements banner ──────────────────────────── */}
        {needsStripeUpdate && bannerMessage ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            <View
              style={{
                backgroundColor: bannerBg,
                borderRadius: radius.md,
                padding: 14,
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 12,
              }}>
              <Feather
                name={bannerIcon as any}
                size={18}
                color={bannerFg}
                style={{ marginTop: 1 }}
              />
              <View style={{ flex: 1, gap: 8 }}>
                <Text
                  variant="bodySmall"
                  weight="semibold"
                  style={{ color: bannerFg, lineHeight: 18 }}>
                  {bannerMessage}
                </Text>
                <TouchableOpacity
                  onPress={emailStripeUpdateLink}
                  disabled={stripeLinkSending}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    alignSelf: 'flex-start',
                  }}>
                  {stripeLinkSending ? (
                    <ActivityIndicator size="small" color={bannerFg} />
                  ) : (
                    <Feather name="mail" size={13} color={bannerFg} />
                  )}
                  <Text
                    variant="caption"
                    weight="semibold"
                    style={{ color: bannerFg }}>
                    {stripeLinkSent
                      ? t('accounts.stripe_link_sent')
                      : t('accounts.email_stripe_link')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null}

        {/* ── Existing accounts ─────────────────────────────────── */}
        {!showAccountEdit && bankAccounts.length > 0 ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
            <Text variant="caption" color="textMuted">
              {bankAccounts.length === 1
                ? 'Your payout account'
                : `Your payout accounts (${bankAccounts.length})`}
            </Text>

            {bankAccounts.map(account => (
              <BankCard
                key={account.id}
                account={account}
                isDefault={!!account.is_default}
                isOnly={bankAccounts.length <= 1}
                loadingAction={actionOnId === account.id}
                colors={colors}
                radius={radius}
                onSetDefault={() => handleSetDefault(account.id)}
                onDelete={() => handleDelete(account.id, account.last4)}
              />
            ))}

            <TouchableOpacity
              onPress={() => setShowAccountEdit(true)}
              activeOpacity={0.75}
              style={{
                marginTop: 6,
                height: 48,
                borderRadius: radius.md,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}>
              <Feather name="plus" size={15} color={colors.primary} />
              <Text
                variant="bodySmall"
                weight="semibold"
                color="primary">
                {t('accounts.add_bank_account_link')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ── Add-account form ──────────────────────────────────── */}
        {showAccountEdit ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            {/* Form header card */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 16,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Feather name="dollar-sign" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="semibold">
                    {bankAccounts.length === 0
                      ? 'Add a payout account'
                      : 'Add another account'}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginTop: 1 }}>
                    Payouts go directly to this bank account
                  </Text>
                </View>
              </View>

              <TextInputField
                {...formHandler('account_holder_name', form)}
                placeholder={t('accounts.account_name_placeholder')}
                label={t('accounts.account_name_label')}
              />

              <TextInputField
                {...formHandler('account_number', form)}
                placeholder={t('accounts.account_number_placeholder')}
                label={t('accounts.account_number_label')}
                keyboardType="numeric"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <TextInputField
                    {...formHandler('transit_code', form)}
                    placeholder={t('accounts.transit_code_placeholder')}
                    label={t('accounts.transit_code_label')}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TextInputField
                    {...formHandler('institution_number', form)}
                    placeholder={t('accounts.institution_number_placeholder')}
                    label={t('accounts.institution_number_label')}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Button
                loading={loading}
                label={
                  bankAccounts.length === 0
                    ? t('accounts.add_bank_account_button')
                    : t('accounts.save_button')
                }
                disabled={loading || !form.dirty || !form.isValid}
                onPress={() => form.handleSubmit()}
                size="lg"
                fullWidth
                style={{ marginTop: 12 }}
              />

              {bankAccounts.length > 0 ? (
                <Button
                  label={t('accounts.cancel_button')}
                  onPress={() => {
                    setShowAccountEdit(false);
                    form.resetForm();
                  }}
                  variant="ghost"
                  size="md"
                  fullWidth
                  style={{ marginTop: 6 }}
                />
              ) : null}
            </View>

            {/* Security note */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 8,
                marginTop: 16,
                paddingHorizontal: 4,
              }}>
              <Feather
                name="shield"
                size={13}
                color={colors.textMuted}
                style={{ marginTop: 1 }}
              />
              <Text
                variant="caption"
                color="textMuted"
                style={{ flex: 1, lineHeight: 17 }}>
                Your banking information is encrypted and processed securely
                by Stripe. SwipeKlin never stores your full account number.
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Outer wrapper
// ─────────────────────────────────────────────────────────────────────────────
const AccountInfomation: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const { user, payment: paymentState } = useSelector(
    (state: any) => state.user,
  );

  const payment = paymentState?.payment ?? paymentState ?? {};
  const bankAccounts = Array.isArray(payment?.bank_accounts)
    ? payment.bank_accounts
    : [];
  const publishableKey = payment?.publishableKey;

  const [configLoading, setConfigLoading] = useState(false);
  const [configError, setConfigError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const fetchPaymentConfig = useCallback(async () => {
    setConfigLoading(true);
    setConfigError('');
    try {
      const result = await dispatch(getPaymentAccount());
      if (result?.meta?.requestStatus === 'rejected') {
        throw new Error(
          result?.payload?.message ||
            result?.error?.message ||
            'Unable to load payment configuration.',
        );
      }
      const returnedPayment =
        result?.payload?.payment ?? result?.payload;
      if (!returnedPayment?.publishableKey) {
        throw new Error(
          'The payment API did not return a Stripe publishable key.',
        );
      }
    } catch (error: any) {
      setConfigError(
        error?.message || 'Unable to load payment configuration.',
      );
    } finally {
      setConfigLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (!publishableKey) fetchPaymentConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishableKey, retryCount]);

  // ── Gate on publishable key ──────────────────────────────────────────
  if (!publishableKey) {
    return (
      <Screen edges={['top', 'bottom']} padded={false}>
        <View style={{ paddingHorizontal: spacing.xl }}>
          <Head
            pageTitle={t('accounts.payout_details')}
            type={2}
            navigation={navigation}
          />
        </View>

        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: spacing.xl,
          }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: configLoading
                ? colors.primarySoft
                : colors.dangerSoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
            {configLoading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : (
              <Feather name="alert-circle" size={30} color={colors.danger} />
            )}
          </View>

          <Text
            variant="body"
            weight="semibold"
            align="center"
            style={{ marginBottom: 6 }}>
            {configLoading
              ? t('accounts.loading_payment_config')
              : 'Payment setup unavailable'}
          </Text>

          {!configLoading ? (
            <>
              <Text
                variant="caption"
                color="textMuted"
                align="center"
                style={{ marginBottom: 20, lineHeight: 18 }}>
                {configError || 'Payment configuration is unavailable.'}
              </Text>
              <Button
                label={t('common.retry', { defaultValue: 'Try again' })}
                onPress={() => setRetryCount(c => c + 1)}
                size="md"
                style={{ minWidth: 150 }}
              />
            </>
          ) : null}
        </View>
      </Screen>
    );
  }

  return (
    <StripeProvider publishableKey={publishableKey}>
      <AccountInfomationContent
        navigation={navigation}
        user={user}
        payment={payment}
        bankAccounts={bankAccounts}
      />
    </StripeProvider>
  );
};

export default AccountInfomation;