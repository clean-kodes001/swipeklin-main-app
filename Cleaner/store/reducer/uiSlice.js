// Cleaner/store/reducer/uiSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  pending: false,
  success: false,
  error: null,
  modal: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setPending: (state, action) => {
      state.pending = !!action.payload;
    },
    setSuccess: (state, action) => {
      state.success = !!action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload ?? null;
    },
    clearError: (state) => {
      state.error = null;
    },
    openModal: (state, action) => {
      state.modal = action.payload ?? null;
    },
    closeModal: (state) => {
      state.modal = null;
    },
    reset: () => initialState,
  },
});

export const {
  setPending,
  setSuccess,
  setError,
  clearError,
  openModal,
  closeModal,
  reset: resetUi,
} = uiSlice.actions;

export default uiSlice.reducer;