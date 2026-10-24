// src/state/actions/profile.ts
//
// Demo-only. Every thunk succeeds immediately (300ms delay so loading
// states are visible). Replace `// REAL API:` lines to wire the backend.

import { createAsyncThunk } from '@reduxjs/toolkit';
import { setUser, setOnboardingStatus } from '../slices/userSlice';
import { mockUser } from '../../domain/mocks';
import { processSuccessMessage } from '../../lib/processSuccessMessage';
import type { User } from '../../domain/models/user';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── GET PROFILE ─────────────────────────────────────────────────────
export const getProfile = createAsyncThunk(
  'profile/get',
  async (_, { dispatch }) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: PROFILE });
    dispatch(setUser(mockUser as User));
    return mockUser;
  },
);

// ─── UPLOAD PROFILE ──────────────────────────────────────────────────
interface UploadProfilePayload {
  formData?: FormData;
  isUpdate?: boolean;
  patch?: Partial<User>;
}

export const uploadProfile = createAsyncThunk(
  'profile/upload',
  async (payload: UploadProfilePayload, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: isUpdate ? 'PUT' : 'POST', path: PROFILE, ... });

    const current = (getState() as { user: { user: User | null } }).user.user ?? mockUser;
    const next = { ...current, ...(payload.patch ?? {}) } as User;
    dispatch(setUser(next));
    return next;
  },
);

// ─── SECURE PROFILE EDIT ─────────────────────────────────────────────
export const secureProfileEdit = createAsyncThunk(
  'profile/secureEdit',
  async (payload: { patch?: Partial<User>; resending?: boolean }, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'POST', path: PROFILE, data: formData, contentType: 'multipart/form-data' });

    if (!payload.resending) {
      const current = (getState() as { user: { user: User | null } }).user.user ?? mockUser;
      const next = { ...current, ...(payload.patch ?? {}) } as User;
      dispatch(setUser(next));
      processSuccessMessage('Profile updated');
      return next;
    }
    return null;
  },
);

// ─── UPLOAD DOCUMENTS ────────────────────────────────────────────────
export const uploadDocuments = createAsyncThunk(
  'profile/uploadDocs',
  async (payload: { isUpdate?: boolean }, { getState }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: isUpdate ? 'PUT' : 'POST', path: PROFILE_DOCUMENT, ... });
    const current = (getState() as { user: { user: User | null } }).user.user ?? mockUser;
    return current;
  },
);

// ─── COMPLETE TRAINING ───────────────────────────────────────────────
export const completeTraining = createAsyncThunk(
  'profile/completeTraining',
  async (_, { dispatch, getState }) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'POST', path: PROFILE_TRAINING, ... });
    const current = (getState() as { user: { user: User | null } }).user.user ?? mockUser;
    const next = {
      ...current,
      document: { ...(current.document ?? {}), training_status: 1 },
    } as User;
    dispatch(setUser(next));
    processSuccessMessage('Training completed');
    return next;
  },
);

// ─── GET ONBOARDING STATUS ───────────────────────────────────────────
export const getOnboardingStatus = createAsyncThunk(
  'profile/onboardingStatus',
  async (_, { dispatch }) => {
    await sleep(250);
    // REAL API: const { data } = await Client({ method: 'GET', path: ONBOARDING_STATUS });

    const demo = {
      can_access_app: 1,
      training_status: 1,
      onboarding_status: {
        status: 'approved' as const,
        needs_update: 0,
        bio_data: 0,
        document_upload: 0,
      },
    };
    dispatch(setOnboardingStatus(demo as never));
    return demo;
  },
);

// ─── CHANGE COUNTRY ──────────────────────────────────────────────────
export const changeCountry = createAsyncThunk(
  'profile/changeCountry',
  async (payload: { country_id: number }, { getState }) => {
    await sleep(250);
    // REAL API: const { data } = await Client({ method: 'POST', path: COUNTRY, data: payload });
    const current = (getState() as { user: { user: User | null } }).user.user ?? mockUser;
    processSuccessMessage('Country updated');
    return { ...current, country_id: payload.country_id };
  },
);

// ─── CONTACT SUPPORT ─────────────────────────────────────────────────
export const contactSupport = createAsyncThunk(
  'profile/contactSupport',
  async (_formData: FormData) => {
    await sleep(400);
    // REAL API: await Client({ method: 'POST', path: CONTACT, data: formData, ... });
    processSuccessMessage('Support request received');
  },
);

// ─── CONTACT US (message form) ───────────────────────────────────────
export const contactUs = createAsyncThunk(
  'profile/contactUs',
  async (_payload: { message_title: string; message: string }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: CONTACT_US, data: { payload } });
    processSuccessMessage('Message sent');
    return true;
  },
);