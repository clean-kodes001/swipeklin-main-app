// src/state/actions/payment.ts
//
// Demo-only. Returns local mock data.

import { createAsyncThunk } from '@reduxjs/toolkit';
import { mockPayments, mockPayoutConfig } from '../../domain/mocks';
import { processSuccessMessage } from '../../lib/processSuccessMessage';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getPayments = createAsyncThunk('payment/getAll', async () => {
  await sleep(300);
  // REAL API: const { data } = await Client({ method: 'GET', path: PAYMENT });
  return mockPayments;
});

export const getPaymentAccount = createAsyncThunk('payment/getAccount', async () => {
  await sleep(250);
  // REAL API: const { data } = await Client({ method: 'GET', path: GET_PAYMENT_ACCOUNT });
  return mockPayoutConfig;
});

export const addPaymentAccount = createAsyncThunk(
  'payment/addAccount',
  async (_payload: { type: 'bank' | 'card'; payout_method_id: string }) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: ADD_PAYMENT_ACCOUNT, data: payload });
    processSuccessMessage('Payout account added');
    return mockPayoutConfig;
  },
);

export const deletePaymentAccount = createAsyncThunk(
  'payment/deleteAccount',
  async (_id: string) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'DELETE', path: `${DELETE_PAYMENT_ACCOUNT}/${id}` });
    processSuccessMessage('Payout account removed');
    return mockPayoutConfig;
  },
);

export const setDefaultPaymentAccount = createAsyncThunk(
  'payment/setDefaultAccount',
  async (_id: string) => {
    await sleep(300);
    // REAL API: const { data } = await Client({ method: 'POST', path: `${SET_DEFAULT_PAYMENT_ACCOUNT}/${id}/default` });
    processSuccessMessage('Default payout account updated');
    return mockPayoutConfig;
  },
);

export const getPaymentMethods = createAsyncThunk(
  'payment/getMethods',
  async () => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: PAYMENTMETHODS });
    return [];
  },
);

export const deletePaymentMethod = createAsyncThunk(
  'payment/deleteMethod',
  async (_id: string) => {
    await sleep(250);
    // REAL API: const { data } = await Client({ method: 'POST', path: DELETE_PAYMENTMETHOD, data: { payment_method_id: id } });
    return [];
  },
);