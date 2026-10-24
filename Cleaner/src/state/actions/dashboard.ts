// src/state/actions/dashboard.ts
//
// Demo-only. All state transitions succeed locally in 200–500ms so the UI
// feels responsive. Replace `// REAL API:` to wire the backend.

import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  setCleanRequest,
  setAcceptedCleanRequest,
  setWalkThrough,
  setArrived,
  setCleanStarted,
  setServerTimeOffset,
  setPendingRating,
  resetCleanFlow,
  setMonitoringConfig,
} from '../slices/userSlice';
import { mockIncomingRequest, mockActiveClean, mockCleaner, mockClean } from '../../domain/mocks';
import { processSuccessMessage } from '../../lib/processSuccessMessage';
import type { Cleaner } from '../../domain/models/clean';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── GET ACTIVE CLEAN ────────────────────────────────────────────────
export const getClean = createAsyncThunk(
  'dashboard/getClean',
  async (_, { dispatch }) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: CLEAN });

    dispatch({ type: 'user/setMessageCount', payload: 0 });
    return null; // no active job initially in demo
  },
);

// ─── SIMULATE INCOMING REQUEST (demo helper) ─────────────────────────
export const simulateIncomingRequest = createAsyncThunk(
  'dashboard/simulateIncomingRequest',
  async (_, { dispatch }) => {
    dispatch(setCleanRequest(mockIncomingRequest as Cleaner));
    return mockIncomingRequest;
  },
);

// ─── ACCEPT ──────────────────────────────────────────────────────────
export const acceptClean = createAsyncThunk(
  'dashboard/acceptClean',
  async (payload: { id: string }, { dispatch }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: `${CLEAN}/${payload.id}`, data: { status: 1 } });

    const accepted: Cleaner = {
      ...mockActiveClean,
      id: payload.id,
      status: 1,
    };
    dispatch(setAcceptedCleanRequest(accepted));
    dispatch(setCleanRequest(null));
    processSuccessMessage('Job accepted');
    return accepted;
  },
);

// ─── REJECT ──────────────────────────────────────────────────────────
export const rejectClean = createAsyncThunk(
  'dashboard/rejectClean',
  async (payload: { id: string }, { dispatch }) => {
    await sleep(250);
    // REAL API: await Client({ method: 'POST', path: CLEAN, data: { id: payload.id, status: 2 } });

    dispatch(setCleanRequest(null));
    dispatch(resetCleanFlow());
    processSuccessMessage('Job rejected');
  },
);

// ─── ARRIVE ──────────────────────────────────────────────────────────
export const arrive = createAsyncThunk(
  'dashboard/arrive',
  async (payload: { id: string }, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'PUT', path: `${CLEAN}/${payload.id}`, data: { id, status: 3 } });

    const now = new Date().toISOString();
    dispatch(setArrived(now));
    dispatch(setServerTimeOffset(0));

    const current = (getState() as { user: { acceptedCleanRequest: Cleaner | null } }).user.acceptedCleanRequest;
    if (current) {
      dispatch(setAcceptedCleanRequest({ ...current, status: 3 }));
    }
    return now;
  },
);

// ─── START (walk-through done) ───────────────────────────────────────
export const start = createAsyncThunk(
  'dashboard/start',
  async (payload: { id: string }, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'PUT', path: `${CLEAN}/${payload.id}`, data: { id, status: 4 } });

    const now = new Date().toISOString();
    dispatch(setCleanStarted(now));
    dispatch(setWalkThrough(false));

    const current = (getState() as { user: { acceptedCleanRequest: Cleaner | null } }).user.acceptedCleanRequest;
    if (current) {
      dispatch(setAcceptedCleanRequest({ ...current, status: 4 }));
    }
    return now;
  },
);

// ─── WALK-THROUGH START ──────────────────────────────────────────────
export const startWalkThrough = createAsyncThunk(
  'dashboard/startWalkThrough',
  async (payload: { id: string }, { dispatch, getState }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: PROPERTY_IMAGES, ... });

    dispatch(setWalkThrough(true));

    const current = (getState() as { user: { acceptedCleanRequest: Cleaner | null } }).user.acceptedCleanRequest;
    if (current) {
      dispatch(
        setAcceptedCleanRequest({
          ...current,
          clean: {
            ...(current.clean ?? mockClean),
            images_time: { start: new Date().toISOString() },
          },
        }),
      );
    }
  },
);

// ─── CANCEL ──────────────────────────────────────────────────────────
export const cancelClean = createAsyncThunk(
  'dashboard/cancelClean',
  async (_payload: { id: string; status: number }, { dispatch }) => {
    await sleep(300);
    // REAL API: await Client({ method: 'PUT', path: `${CLEAN}/${id}`, data: { ... } });

    dispatch(resetCleanFlow());
    processSuccessMessage('Cleaning cancelled');
  },
);

// ─── END CLEAN ───────────────────────────────────────────────────────
export const endClean = createAsyncThunk(
  'dashboard/endClean',
  async (payload: { id: string }, { dispatch }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'PUT', path: `${CLEAN}/${id}`, ... });

    dispatch(setPendingRating(payload.id));
    dispatch(resetCleanFlow());
    processSuccessMessage('Cleaning completed');
    return payload.id;
  },
);

// ─── AMEND ───────────────────────────────────────────────────────────
export const amend = createAsyncThunk(
  'dashboard/amend',
  async (
    _payload: {
      clean_id: string;
      bedrooms: number;
      washrooms: number;
      kitchens: number;
      otherrooms: number;
      livingrooms: number;
      dinningrooms: number;
      laundryrooms: number;
      officerooms: number;
      extras: { refridgerator: number; stove: number; dish_washer: number; microwave: number };
      ammendment_comment?: string;
    },
  ) => {
    await sleep(500);
    // REAL API: const { data } = await Client({ method: 'POST', path: AMEND_CLEAN, data: payload });
    processSuccessMessage('Amendment sent for review');
    return true;
  },
);

// ─── RATE CUSTOMER ───────────────────────────────────────────────────
export const rateUser = createAsyncThunk(
  'dashboard/rateUser',
  async (_payload: {
    id: string;
    status: number;
    review_rating: number;
    review_comment?: string;
  }) => {
    await sleep(400);
    // REAL API: await Client({ method: 'PUT', path: `${CLEAN}/${id}`, data: payload });
    processSuccessMessage('Thanks for the rating');
    return true;
  },
);

// ─── ONLINE / OFFLINE ────────────────────────────────────────────────
export const changeStatus = createAsyncThunk(
  'dashboard/changeStatus',
  async (
    payload: {
      online: 0 | 1;
      current_location?: string;
      current_position?: { lat: number; lng: number };
    },
    { dispatch, getState },
  ) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'POST', path: ONLINE, data: payload });

    const current = (getState() as { user: { user: { online?: 0 | 1 } | null } }).user.user;
    if (current) {
      dispatch({ type: 'user/setUser', payload: { ...current, online: payload.online } });
    }
    return payload;
  },
);

// ─── POSITION PUSH ───────────────────────────────────────────────────
export const updateStatus = createAsyncThunk(
  'dashboard/updateStatus',
  async (payload: {
    online: 1;
    current_location?: string;
    current_position?: { lat: number; lng: number };
    user_id?: number;
  }) => {
    await sleep(150);
    // REAL API: const { data } = await Client({ method: 'POST', path: ONLINE, data: payload });
    return payload;
  },
);

// ─── JOB-SITE SAMPLE (BUG-016) ───────────────────────────────────────
export const SAMPLE_TIMEOUT_MS = 15000;

export const postLocationSample = createAsyncThunk(
  'dashboard/postLocationSample',
  async (
    payload: {
      id: string;
      lat: number | null;
      lng: number | null;
      accuracy_m: number | null;
      source: 'heartbeat' | 'foreground' | 'permission_lost' | 'status_change';
    },
    { dispatch },
  ) => {
    await sleep(120);
    // REAL API: const { data } = await Client({ method: 'POST', path: `${CLEAN}/${id}/location`, ... });

    // Default server thresholds
    const monitoring = {
      enabled: true,
      sample_interval_seconds: 60,
      arrival_radius_m: 50,
      radius_m: 100,
    };
    dispatch(setMonitoringConfig(monitoring as never));

    return { monitoring, result: { is_off_site: false, away_seconds: 0 } };
  },
);

// ─── UPLOAD PROPERTY IMAGE ───────────────────────────────────────────
export const UPLOAD_TIMEOUT_MS = 60000;

export const uploadPropertyImages = createAsyncThunk(
  'dashboard/uploadPropertyImages',
  async (payload: { uri: string; id: string }, { dispatch, getState }) => {
    await sleep(500);
    // REAL API: const { data } = await Client({ method: 'POST', path: PROPERTY_IMAGES, ... });

    const current = (getState() as { user: { acceptedCleanRequest: Cleaner | null } }).user.acceptedCleanRequest;
    if (current && current.clean) {
      const images = [...(current.clean.images_link ?? []), payload.uri];
      dispatch(
        setAcceptedCleanRequest({
          ...current,
          clean: { ...current.clean, images_link: images },
        }),
      );
    }
    return payload.uri;
  },
);

// ─── DELETE PROPERTY IMAGE ───────────────────────────────────────────
export const deletePropertyImage = createAsyncThunk(
  'dashboard/deletePropertyImage',
  async (payload: { uri: string }, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'POST', path: PROPERTY_IMAGES, ... });

    const current = (getState() as { user: { acceptedCleanRequest: Cleaner | null } }).user.acceptedCleanRequest;
    if (current && current.clean) {
      const images = (current.clean.images_link ?? []).filter((u) => u !== payload.uri);
      dispatch(
        setAcceptedCleanRequest({
          ...current,
          clean: { ...current.clean, images_link: images },
        }),
      );
    }
    processSuccessMessage('Image deleted');
  },
);