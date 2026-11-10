// Customer/src/lib/payments/useAddCard.ts
import { useCallback, useState } from 'react';
import { useStripe } from '@stripe/stripe-react-native';
import { Client } from '../api/client';
import { PAYMENTMETHODS_SETUP } from '../api/endpoints';
import { showToast } from '../feedback/showToast';

interface AddCardResult {
  success: boolean;
  errorMessage?: string;
}

export const useAddCard = () => {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  const addCard = useCallback(async (): Promise<AddCardResult> => {
    setLoading(true);
    try {
      // 1. Ask backend for a fresh SetupIntent + ephemeral key
      const { data } = await Client<{
        customer: any;
        ephemeral_key: string;
        setup_intent: any;
        publishableKey: string;
      }>({
        method: 'GET',
        path: PAYMENTMETHODS_SETUP,
        processError: false,
      });

      if (!data?.customer || !data?.ephemeral_key || !data?.setup_intent?.client_secret) {
        throw new Error('Invalid payment sheet setup response');
      }

      // 2. Initialize the sheet
      const initRes = await initPaymentSheet({
        merchantDisplayName: 'SwipeKlin',
        customerId: data.customer.id,
        customerEphemeralKeySecret: data.ephemeral_key,
        setupIntentClientSecret: data.setup_intent.client_secret,
        allowsDelayedPaymentMethods: false,
        returnURL: 'www.swipeklin.com://dashboard',
        defaultBillingDetails: {
          name: data.customer.name ?? '',
          email: data.customer.email ?? '',
          phone: data.customer.phone ?? '',
          address: { country: 'CA' },
        },
      });

      if (initRes.error) {
        throw new Error(initRes.error.message || 'Could not open payment sheet');
      }

      // 3. Show sheet — resolves when user finishes or cancels
      const presentRes = await presentPaymentSheet();
      if (presentRes.error) {
        if (presentRes.error.code === 'Canceled') {
          return { success: false };
        }
        throw new Error(presentRes.error.message || 'Payment sheet failed');
      }

      // 4. Success — the backend's setup_intent hook has attached the PM.
      //    We deliberately don't wait here; the caller polls via getPaymentMethods.
      return { success: true };
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Could not add card';
      showToast({ type: 0, message: msg });
      return { success: false, errorMessage: msg };
    } finally {
      setLoading(false);
    }
  }, [initPaymentSheet, presentPaymentSheet]);

  return { addCard, loading };
};