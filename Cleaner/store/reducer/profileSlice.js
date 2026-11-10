// Cleaner/store/reducer/profileSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { uploadProfile } from '../actions/profile/uploadProfile';
import { uploadDocument } from '../actions/profile/uploadDocument';
import { uploadTraining } from '../actions/profile/uploadTraining';
import { goToImageStep } from '../actions/profile/goToImageStep';

const initialState = {
  pending: false,
  error: null,
  avatar: null,
  completeProfileStage: 1,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setAvatar: (state, action) => {
      state.avatar = action.payload ?? null;
    },
    setCompleteProfileStage: (state, action) => {
      state.completeProfileStage = Number(action.payload) || 1;
    },
    resetProfile: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(uploadProfile.pending, (state) => {
        state.pending = true;
      })
      .addCase(uploadProfile.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(uploadProfile.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload?.message ?? null;
      })
      .addCase(uploadDocument.pending, (state) => {
        state.pending = true;
      })
      .addCase(uploadDocument.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(uploadDocument.rejected, (state) => {
        state.pending = false;
      })
      .addCase(uploadTraining.pending, (state) => {
        state.pending = true;
      })
      .addCase(uploadTraining.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(uploadTraining.rejected, (state) => {
        state.pending = false;
      })
      .addCase(goToImageStep.fulfilled, (state, action) => {
        if (action.payload?.nextStage) {
          state.completeProfileStage = action.payload.nextStage;
        }
      });
  },
});

export const { setAvatar, setCompleteProfileStage, resetProfile } = profileSlice.actions;
export default profileSlice.reducer;