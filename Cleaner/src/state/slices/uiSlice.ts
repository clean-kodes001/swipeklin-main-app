// src/state/slices/uiSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  pending: boolean;
  success: boolean;
  error: string | null;
  whichModal: string | null;
  successModalData: Record<string, unknown>;
}

const initialState: UIState = {
  pending: false,
  success: false,
  error: null,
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
    setSuccess(state, action: PayloadAction<boolean>) {
      state.success = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    openModal(state, action: PayloadAction<{ type: string; data?: Record<string, unknown> }>) {
      state.whichModal = action.payload.type;
      state.successModalData = action.payload.data ?? {};
    },
    closeModal(state) {
      state.whichModal = null;
      state.successModalData = {};
    },
  },
});

export const { setPending, setSuccess, setError, openModal, closeModal } =
  uiSlice.actions;
export default uiSlice.reducer;