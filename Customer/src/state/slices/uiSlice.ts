// Customer/src/state/slices/uiSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { acceptAmend } from '../actions/dashboard/acceptAmend';
import { declineAmend } from '../actions/dashboard/declineAmend';
import { contactSupport } from '../actions/profile/contactSupport';
import { contactUs } from '../actions/profile/contactUs';

interface UiState {
  pending: boolean;
  error: string | null;
  success: boolean;
  whichModal: string | null;
  successModalData: any;
}

const initialState: UiState = {
  pending: false,
  error: null,
  success: false,
  whichModal: null,
  successModalData: {},
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setPending(state, action: PayloadAction<boolean>) {
      state.pending = action.payload;
    },
    setUiError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    showSuccessModal(
      state,
      action: PayloadAction<{ type: string; data?: any }>,
    ) {
      state.whichModal = action.payload.type;
      state.successModalData = action.payload.data ?? {};
    },
    closeModal(state) {
      state.whichModal = null;
      state.successModalData = {};
    },
  },
  extraReducers: builder => {
    builder.addCase(acceptAmend.pending, state => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(acceptAmend.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
    builder.addCase(acceptAmend.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'amend_failed';
    });

    builder.addCase(declineAmend.pending, state => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(declineAmend.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
    builder.addCase(declineAmend.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'amend_failed';
    });

    builder.addCase(contactSupport.pending, state => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(contactSupport.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
    builder.addCase(contactSupport.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'support_failed';
    });

    builder.addCase(contactUs.pending, state => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(contactUs.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
    builder.addCase(contactUs.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'contact_failed';
    });
  },
});

export const { setPending, setUiError, showSuccessModal, closeModal } =
  uiSlice.actions;

export default uiSlice.reducer;