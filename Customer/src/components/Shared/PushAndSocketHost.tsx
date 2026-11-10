// Customer/src/components/Shared/PushAndSocketHost.tsx
import React from 'react';
import OneSignalManager from '../../lib/push/OneSignalManager';
import { useCleanSocket } from '../../lib/socket/useCleanSocket';

/**
 * Mounts the OneSignal listener and the private clean.${userId} socket
 * listener for the lifetime of the authed session. Place once inside
 * <RootNavigator>, below <StripeRoot>.
 */
export const PushAndSocketHost: React.FC = () => {
  useCleanSocket();
  return <OneSignalManager />;
};

export default PushAndSocketHost;