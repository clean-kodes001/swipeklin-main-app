// Customer/src/components/Shared/StripeRoot.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { StripeProvider } from '@stripe/stripe-react-native';
import { useSelector } from 'react-redux';

import { Client } from '../../lib/api/client';
import { PAYMENTMETHODS_SETUP } from '../../lib/api/endpoints';
import type { RootState } from '../../state/slices/rootReducer';

export interface PaymentSheetSetup {
  customer: any;
  ephemeral_key: string;
  setup_intent: any;
  publishableKey: string;
}

interface StripeContextValue {
  publishableKey: string | null;
  setup: PaymentSheetSetup | null;
  setupError: string | null;
  getSetup: (force?: boolean) => Promise<PaymentSheetSetup | null>;
}

const StripeContext = createContext<StripeContextValue>({
  publishableKey: null,
  setup: null,
  setupError: null,
  getSetup: async () => null,
});

export const useStripeSetup = () => useContext(StripeContext);

interface Props {
  children: React.ReactNode;
}

const MAX_BOOTSTRAP_RETRIES = 3;
const RETRY_BACKOFF_MS = [1000, 3000, 8000]; // 1s, 3s, 8s between attempts

export const StripeRoot: React.FC<Props> = ({ children }) => {
  const authed = useSelector((s: RootState) => s.user.authed);
  const userId = useSelector((s: RootState) => s.user.user?.id);

  const [setup, setSetup] = useState<PaymentSheetSetup | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Single shared in-flight promise — every caller awaits the same request.
  const fetchingRef = useRef<Promise<PaymentSheetSetup | null> | null>(null);

  // True only after the *first* bootstrap attempt finishes (success or all
  // retries exhausted). Lets callers distinguish "not tried yet" from
  // "tried and failed".
  const bootstrapDoneRef = useRef(false);

  const fetchSetup = useCallback(async (): Promise<PaymentSheetSetup | null> => {
    try {
      const res = await Client<any>({
        method: 'GET',
        path: PAYMENTMETHODS_SETUP,
        processError: false,
      });

      const root = res?.data?.data ?? res?.data ?? null;
      console.log('root',root )

      if (!root) {
        setSetupError('Empty setup response from server');
        return null;
      }

      const key =
        root.publishableKey ??
        root.publishable_key ??
        root.stripe_publishable_key ??
        null;

      if (!key) {
        setSetupError('Server did not return a publishableKey');
        // Return the payload anyway — some flows (getSetup consumers that
        // don't need the key) can still use it. Provider will not mount.
        return root as PaymentSheetSetup;
      }

      setSetupError(null);
      setPublishableKey(key);
      setSetup(root as PaymentSheetSetup);
      return root as PaymentSheetSetup;
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        'Failed to fetch payment setup';

      // 401 = authed race; a retry won't help until the token settles.
      // Other errors (network, 5xx) are worth retrying.
      setSetupError(msg);
      return null;
    }
  }, []);

  /**
   * Returns the cached setup if available. Otherwise:
   *   - if a request is already in flight, returns that same promise
   *     (regardless of `force` — no duplicate concurrent requests)
   *   - otherwise starts a new request
   */
  const getSetup = useCallback(
    async (force = false): Promise<PaymentSheetSetup | null> => {
      if (!authed) return null;

      // A request is already running — join it.
      if (fetchingRef.current) {
        return fetchingRef.current;
      }

      // Cache hit (unless caller explicitly wants fresh data).
      if (!force && setup) return setup;

      const promise = fetchSetup().finally(() => {
        fetchingRef.current = null;
        bootstrapDoneRef.current = true;
      });

      fetchingRef.current = promise;
      return promise;
    },
    [fetchSetup, setup, authed],
  );

  // Bootstrap once after login. On failure, retry up to MAX_BOOTSTRAP_RETRIES
  // with backoff. Stop retrying immediately if the user logs out.
  useEffect(() => {
    if (!authed || !userId) return;
    if (publishableKey) return;
    if (fetchingRef.current) return;
    bootstrapDoneRef.current = false;

    let cancelled = false;
    let attempt = 0;

    const runAttempt = async () => {
      if (cancelled || publishableKey) return;

      const result = await getSetup(true);
      if (cancelled) return;

      // Success or missing-key — either way, stop retrying.
      if (result !== null) {
        // If the server returned a payload but no publishableKey, retrying
        // won't magically add one — stop after the first attempt.
        return;
      }

      // Failure — retry with backoff unless the user logged out mid-flight.
      if (attempt < MAX_BOOTSTRAP_RETRIES) {
        const delay = RETRY_BACKOFF_MS[attempt] ?? 8000;
        attempt += 1;
        setTimeout(() => {
          if (!cancelled && authed) void runAttempt();
        }, delay);
      }
    };

    void runAttempt();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, userId]);

  // Clear Stripe state on logout so the next session re-bootstraps cleanly.
  useEffect(() => {
    if (!authed) {
      setSetup(null);
      setPublishableKey(null);
      setSetupError(null);
      bootstrapDoneRef.current = false;
    }
  }, [authed]);

  const value: StripeContextValue = {
    publishableKey,
    setup,
    setupError,
    getSetup,
  };

  if (!publishableKey) {
    return (
      <StripeContext.Provider value={value}>{children}</StripeContext.Provider>
    );
  }

  return (
    <StripeContext.Provider value={value}>
      <StripeProvider
        publishableKey={publishableKey}
        urlScheme="www.swipeklin.com"
        merchantIdentifier="merchant.com.swipeklin"
      >
        {children}
      </StripeProvider>
    </StripeContext.Provider>
  );
};

export default StripeRoot;