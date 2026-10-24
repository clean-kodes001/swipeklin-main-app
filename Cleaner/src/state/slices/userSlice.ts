// src/state/slices/userSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { User } from '../../domain/models/user';
import type { Cleaner } from '../../domain/models/clean';
import type { OnboardingStatus } from '../../domain/models/document';
import type { PayoutConfig } from '../../domain/models/payment';

interface MonitoringState {
  awaySince: number | null;
  lastSampleAt: number | null;
  permissionState: 'granted' | 'denied' | null;
}

interface LivePosition {
  lat: number;
  lng: number;
  accuracy?: number;
  at: number;
}

interface UserState {
  user: User | null;
  onboardingStatus: OnboardingStatus | null;
  payment: PayoutConfig | null;

  // Active job flow
  cleanRequest: Cleaner | null;
  acceptedCleanRequest: Cleaner | null;
  walkThroughState: boolean | null;
  arrivedState: string | null;
  cleanStartedState: string | null;
  serverTimeOffset: number;
  localTimeRequestCameIn: string | null;
  pendingRating: string | null;

  // Chat
  messageCount: number;

  // Job-site monitoring
  livePosition: LivePosition | null;
  monitoring: MonitoringState;
  monitoringConfig: {
    enabled?: boolean;
    sample_interval_seconds?: number;
    arrival_radius_m?: number;
    radius_m?: number;
  } | null;

  // Loading
  pending: boolean;
  pendingProfile: boolean;
  pendingPayment: boolean;
}

const initialState: UserState = {
  user: null,
  onboardingStatus: null,
  payment: null,
  cleanRequest: null,
  acceptedCleanRequest: null,
  walkThroughState: null,
  arrivedState: null,
  cleanStartedState: null,
  serverTimeOffset: 0,
  localTimeRequestCameIn: null,
  pendingRating: null,
  messageCount: 0,
  livePosition: null,
  monitoring: { awaySince: null, lastSampleAt: null, permissionState: null },
  monitoringConfig: null,
  pending: false,
  pendingProfile: false,
  pendingPayment: false,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
    },
    setOnboardingStatus(state, action: PayloadAction<OnboardingStatus | null>) {
      state.onboardingStatus = action.payload;
    },
    setPayment(state, action: PayloadAction<PayoutConfig | null>) {
      state.payment = action.payload;
    },
    setCleanRequest(state, action: PayloadAction<Cleaner | null>) {
      state.cleanRequest = action.payload;
      state.localTimeRequestCameIn = action.payload
        ? new Date().toISOString()
        : null;
    },
    setAcceptedCleanRequest(state, action: PayloadAction<Cleaner | null>) {
      state.acceptedCleanRequest = action.payload;
    },
    setWalkThrough(state, action: PayloadAction<boolean | null>) {
      state.walkThroughState = action.payload;
    },
    setArrived(state, action: PayloadAction<string | null>) {
      state.arrivedState = action.payload;
    },
    setCleanStarted(state, action: PayloadAction<string | null>) {
      state.cleanStartedState = action.payload;
    },
    setServerTimeOffset(state, action: PayloadAction<number>) {
      state.serverTimeOffset = action.payload;
    },
    setPendingRating(state, action: PayloadAction<string | null>) {
      state.pendingRating = action.payload;
    },
    incrementMessageCount(state) {
      state.messageCount = (state.messageCount || 0) + 1;
    },
    setMessageCount(state, action: PayloadAction<number>) {
      state.messageCount = action.payload;
    },
    setUserOnline(state, action: PayloadAction<0 | 1>) {
      if (state.user) state.user.online = action.payload;
    },
    setLivePosition(state, action: PayloadAction<LivePosition | null>) {
      state.livePosition = action.payload;
    },
    setMonitoringPermission(
      state,
      action: PayloadAction<'granted' | 'denied' | null>,
    ) {
      state.monitoring.permissionState = action.payload;
    },
    setMonitoringConfig(state, action: PayloadAction<UserState['monitoringConfig']>) {
      state.monitoringConfig = action.payload;
    },
    setPending(state, action: PayloadAction<{ key: 'pending' | 'pendingProfile' | 'pendingPayment'; value: boolean }>) {
      state[action.payload.key] = action.payload.value;
    },
    resetCleanFlow(state) {
      state.cleanRequest = null;
      state.acceptedCleanRequest = null;
      state.walkThroughState = null;
      state.arrivedState = null;
      state.cleanStartedState = null;
      state.localTimeRequestCameIn = null;
      state.livePosition = null;
      state.monitoring = { awaySince: null, lastSampleAt: null, permissionState: null };
    },
    logout() {
      return initialState;
    },
  },
});

export const {
  setUser,
  setOnboardingStatus,
  setPayment,
  setCleanRequest,
  setAcceptedCleanRequest,
  setWalkThrough,
  setArrived,
  setCleanStarted,
  setServerTimeOffset,
  setPendingRating,
  incrementMessageCount,
  setMessageCount,
  setUserOnline,
  setLivePosition,
  setMonitoringPermission,
  setMonitoringConfig,
  setPending,
  resetCleanFlow,
  logout,
} = userSlice.actions;
export default userSlice.reducer;