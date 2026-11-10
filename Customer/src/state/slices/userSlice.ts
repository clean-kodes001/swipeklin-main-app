// Customer/src/state/slices/userSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { User } from '../../domain/models/user';

// ── Onboarding ────────────────────────────────────────────────────────
import { login } from '../actions/onboarding/login';
import { register } from '../actions/onboarding/register';
import { otpVerification } from '../actions/onboarding/otpVerification';
import { forgotPassword } from '../actions/onboarding/forgotPassword';
import { forgotPasswordOtpVerification } from '../actions/onboarding/forgotPasswordOtpVerification';
import { authenticated } from '../actions/onboarding/authenticated';
import { unAuthenticated } from '../actions/onboarding/unAuthenticated';
import {
  googleLoginAction,
  completeGoogleLogin,
} from '../actions/onboarding/googleLogin';
import { appleLoginAction } from '../actions/onboarding/appleLogin';

// ── Profile ───────────────────────────────────────────────────────────
import { getProfile } from '../actions/profile/getProfile';
import { uploadProfile } from '../actions/profile/uploadProfile';
import { uploadUserProfile } from '../actions/profile/uploadUserProfile';
import { secureProfileEdit } from '../actions/profile/secureProfileEdit';
import { uploadImage } from '../actions/profile/uploadImage';
import { goToImageStep } from '../actions/profile/goToImageStep';
import { completeProfile } from '../actions/profile/completeProfile';
import { contactSupport } from '../actions/profile/contactSupport';
import { contactUs } from '../actions/profile/contactUs';

// ── Dashboard ─────────────────────────────────────────────────────────
import { getClean } from '../actions/dashboard/getClean';
import { clean } from '../actions/dashboard/clean';
import { cleanCalculate } from '../actions/dashboard/cleanCalculate';
import { cancelClean } from '../actions/dashboard/cancelClean';
import { endClean } from '../actions/dashboard/endClean';
import { rateCleaner } from '../actions/dashboard/rateCleaner';
import { retryClean } from '../actions/dashboard/retryClean';
import { contactMe } from '../actions/dashboard/contactMe';
import { acceptAmend } from '../actions/dashboard/acceptAmend';
import { declineAmend } from '../actions/dashboard/declineAmend';

// ── Pagination ────────────────────────────────────────────────────────
import { getPaginatedItems } from '../actions/user/getPaginatedItems';

// Clean statuses that mean the job is finished — the sheet should return
// to the booking form and the clean should be treated as no longer active.
const ENDED_STATUSES = [5, 6, 7, 9, 10, 12];
const RATING_STATUSES = [7, 10];

interface UserState {
  user: User | null;
  authed: boolean;
  justLoggedOut: boolean;
  pending: boolean;
  pendingRating: string | null;
  pendingTipCleanAmount: number;
  profilePending: boolean;
  success: boolean;
  error: string | null;
  clean: any | null;
  cleanCalculateData: any | null;
  cleanCanceled: boolean;
  shouldShowContactMeModal: boolean;
  requestOppParty: any | null;
  amendRequest: any | null;
  cleanersLocation: any | null;
  amendRequestTime: string | null;
  arrivedState: string | null;
  serverTimeOffset: number;
  messageCount: number;
  completeProfileStage: number | null;
  avatar: string | null;
  avatarUri: string | null;

  // Id of the most recent clean the user cancelled. Used to reject stale
  // getClean responses that still report this clean as non-terminal (the
  // backend read replica lags the cancellation write by a few hundred ms).
  // Cleared as soon as getClean confirms the clean is terminal or absent.
  canceledCleanId: string | null;
}

const initialState: UserState = {
  user: null,
  authed: false,
  justLoggedOut: false,
  pending: false,
  pendingRating: null,
  pendingTipCleanAmount: 0,
  profilePending: false,
  success: false,
  error: null,
  clean: null,
  cleanCalculateData: null,
  cleanCanceled: false,
  shouldShowContactMeModal: false,
  requestOppParty: null,
  amendRequest: null,
  cleanersLocation: null,
  amendRequestTime: null,
  arrivedState: null,
  serverTimeOffset: 0,
  messageCount: 0,
  completeProfileStage: null,
  avatar: null,
  avatarUri: null,
  canceledCleanId: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
      state.authed = !!action.payload;
      if (action.payload) state.justLoggedOut = false;
    },
    logout(state) {
      state.user = null;
      state.authed = false;
      state.justLoggedOut = true;
      state.pendingRating = null;
      state.pendingTipCleanAmount = 0;
      state.clean = null;
      state.cleanersLocation = null;
      state.messageCount = 0;
      state.shouldShowContactMeModal = false;
      state.completeProfileStage = null;
      state.cleanCalculateData = null;
      state.canceledCleanId = null;
    },
    clearJustLoggedOut(state) {
      state.justLoggedOut = false;
    },

    // ── Reset a stuck `pending` flag ────────────────────────────────
    // Called from AuthNavigator (or App.tsx) when the app returns to the
    // foreground. Handles the case where a thunk (social login, register,
    // etc.) was mid-flight when the OS backgrounded the app, and the
    // promise never resolved — so `pending` stayed `true` forever and every
    // auth screen showed a spinner on a stuck button.
    clearPending(state) {
      state.pending = false;
      state.error = null;
    },

    setCleanerslocation(state, action) {
      state.cleanersLocation = action.payload;
    },
    setPendingRatingFromNotification(state, action) {
      state.pendingRating = action.payload;
    },
    clearPendingRatings(state) {
      state.pendingRating = null;
      state.pendingTipCleanAmount = 0;
    },
    showContactMeModal(state) {
      state.shouldShowContactMeModal = true;
    },
    hideContactMeModal(state) {
      state.shouldShowContactMeModal = false;
    },
    setCompleteProfileStage(state, action) {
      state.completeProfileStage = action.payload;
    },
    setServerTimeOffset(state, action) {
      state.serverTimeOffset = action.payload;
    },
    resetCleanRequest(state, action) {
      state.pendingTipCleanAmount = state.clean?.amount ?? 0;
      state.pendingRating = action.payload?.id ?? state.clean?.id ?? null;
      state.clean = null;
      state.requestOppParty = null;
      state.amendRequest = null;
      state.messageCount = 0;
      state.shouldShowContactMeModal = false;
      state.amendRequestTime = null;
      state.cleanersLocation = null;
    },
    clearCleanRequest(state) {
      state.clean = null;
      state.requestOppParty = null;
      state.amendRequest = null;
      state.shouldShowContactMeModal = false;
      state.messageCount = 0;
      state.amendRequestTime = null;
      state.cleanersLocation = null;
    },
    removeClean(state) {
      state.clean = null;
      state.requestOppParty = null;
      state.shouldShowContactMeModal = false;
      state.messageCount = 0;
      state.cleanersLocation = null;
    },
    updateClean(state, action) {
      state.clean = action.payload;
    },
    setAmendRequest(state, action) {
      state.amendRequest = action.payload;
      state.clean = action.payload;
    },
    setRequestOppParty(state, action) {
      state.requestOppParty = action.payload;
    },
    resetCleanCanceled(state) {
      state.cleanCanceled = false;
    },
    incrementMessageCount(state) {
      state.messageCount = (state.messageCount || 0) + 1;
    },
    setMessageCount(state, action) {
      state.messageCount = action.payload;
    },
    decrementMessageCount(state, action) {
      state.messageCount = Math.max(
        0,
        (state.messageCount || 0) - (action.payload || 1),
      );
    },
  },
  extraReducers: (builder) => {
    // ── Bootstrap ──────────────────────────────────────────────────────
    builder.addCase(unAuthenticated.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(unAuthenticated.fulfilled, (state) => {
      state.pending = false;
      state.pendingRating = null;
      state.profilePending = false;
    });
    builder.addCase(unAuthenticated.rejected, (state) => {
      state.pending = false;
    });
    builder.addCase(authenticated.fulfilled, () => {});

    // ── Login ──────────────────────────────────────────────────────────
    builder.addCase(login.pending, (state) => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(login.fulfilled, (state, action) => {
      state.pending = false;
      state.user = action.payload;
      state.authed = true;
      state.justLoggedOut = false;
    });
    builder.addCase(login.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'login_failed';
    });

    // ── Google (native SDK / browser open) ─────────────────────────────
    builder.addCase(googleLoginAction.pending, (state) => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(googleLoginAction.fulfilled, (state, action) => {
      state.pending = false;
      state.user = action.payload;
      state.authed = true;
      state.justLoggedOut = false;
    });
    builder.addCase(googleLoginAction.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'google_failed';
    });

    // ── Google (browser callback) ──────────────────────────────────────
    builder.addCase(completeGoogleLogin.pending, (state) => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(completeGoogleLogin.fulfilled, (state, action) => {
      state.pending = false;
      state.user = action.payload;
      state.authed = true;
      state.justLoggedOut = false;
    });
    builder.addCase(completeGoogleLogin.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'google_failed';
    });

    // ── Apple ──────────────────────────────────────────────────────────
    builder.addCase(appleLoginAction.pending, (state) => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(appleLoginAction.fulfilled, (state, action) => {
      state.pending = false;
      state.user = action.payload;
      state.authed = true;
      state.justLoggedOut = false;
    });
    builder.addCase(appleLoginAction.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'apple_failed';
    });

    // ── Register / OTP / Forgot ────────────────────────────────────────
    builder.addCase(register.pending, (state) => {
      state.pending = true;
      state.error = null;
    });
    builder.addCase(register.fulfilled, (state, action) => {
      state.pending = false;
      if (action.payload?.user) {
        state.user = action.payload.user;
        state.authed = true;
      }
      if (typeof action.payload?.stage === 'number') {
        state.completeProfileStage = action.payload.stage;
      }
    });
    builder.addCase(register.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? 'register_failed';
    });

    builder.addCase(otpVerification.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(otpVerification.fulfilled, (state) => {
      state.pending = false;
    });
    builder.addCase(otpVerification.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(forgotPassword.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(forgotPassword.fulfilled, (state) => {
      state.pending = false;
    });
    builder.addCase(forgotPassword.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(forgotPasswordOtpVerification.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(forgotPasswordOtpVerification.fulfilled, (state) => {
      state.pending = false;
    });
    builder.addCase(forgotPasswordOtpVerification.rejected, (state) => {
      state.pending = false;
    });

    // ── Profile ────────────────────────────────────────────────────────
    builder.addCase(getProfile.pending, (state) => {
      state.profilePending = true;
      state.error = null;
    });
    builder.addCase(getProfile.fulfilled, (state, action) => {
      state.profilePending = false;
      state.user = action.payload;
    });
    builder.addCase(getProfile.rejected, (state) => {
      state.profilePending = false;
    });

    builder.addCase(uploadProfile.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(uploadProfile.fulfilled, (state, action) => {
      state.pending = false;
      if (action.payload?.user) state.user = action.payload.user;
      state.completeProfileStage =
        typeof action.payload?.nextStage === 'number'
          ? action.payload.nextStage
          : 3;
    });
    builder.addCase(uploadProfile.rejected, (state) => {
      state.pending = false;
      state.completeProfileStage = 3;
    });

    builder.addCase(uploadUserProfile.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(uploadUserProfile.fulfilled, (state, action) => {
      state.pending = false;
      if (action.payload) state.user = action.payload;
    });
    builder.addCase(uploadUserProfile.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(secureProfileEdit.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(secureProfileEdit.fulfilled, (state, action) => {
      state.pending = false;
      if (action.payload) state.user = action.payload;
    });
    builder.addCase(secureProfileEdit.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(completeProfile.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(completeProfile.fulfilled, (state, action) => {
      state.pending = false;
      if (action.payload?.user) state.user = action.payload.user;
      state.completeProfileStage = action.payload?.nextStage ?? null;
    });
    builder.addCase(completeProfile.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(uploadImage.fulfilled, (state, action) => {
      state.completeProfileStage = action.payload.nextStage;
      state.avatar = action.payload.avatar;
    });

    builder.addCase(goToImageStep.fulfilled, (state, action) => {
      state.completeProfileStage = action.payload.nextStage;
    });

    // ── Dashboard ──────────────────────────────────────────────────────
    builder.addCase(cleanCalculate.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(cleanCalculate.fulfilled, (state, action) => {
      state.pending = false;
      state.cleanCalculateData = action.payload;
    });
    builder.addCase(cleanCalculate.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(clean.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(clean.fulfilled, (state, action) => {
      state.pending = false;
      state.clean = action.payload;
      state.shouldShowContactMeModal = false;
    });
    builder.addCase(clean.rejected, (state) => {
      state.pending = false;
    });

    // ─────────────────────────────────────────────────────────────────
    // getClean.fulfilled — the unread badge fix + terminal clean handling
    // ─────────────────────────────────────────────────────────────────
    //
    // 1. Unread badge: only RAISE, never lower. The single place that
    //    lowers it is HomeScreen.onOpenChat → setMessageCount(0). A
    //    Pusher chat.message listener dispatches incrementMessageCount()
    //    so the badge also climbs between getClean polls.
    //
    // 2. Terminal clean: if the server returns a finished clean
    //    (status 5/6/7/9/10/12), and the user hasn't rated it yet, we
    //    still want the tip/rating flow to fire. But we must NOT let the
    //    ended clean sit in state.clean — otherwise the HomeSheet
    //    re-renders "matched" forever and the user can't book a new
    //    clean. So: promote the ended clean into pendingRating (for 7/10)
    //    and clear state.clean.
    //
    // 3. Stale-cancel guard: after cancelClean.fulfilled set
    //    canceledCleanId, any getClean response that still reports that
    //    same clean as NON-terminal is a replica-lag artefact. Dropping
    //    it prevents the Home screen from flickering back into the search
    //    view (isSearching=true with a fresh 5-min countdown) and then
    //    out again on the next poll.
    //
    builder.addCase(getClean.fulfilled, (state, action) => {
      state.pending = false;
      const incomingClean = action.payload?.clean;
      const incomingUnread = Number(action.payload?.unread_chat_count ?? 0);

      // ── Stale-cancel guard ────────────────────────────────────────
      // If we recently cancelled a clean and the server still reports it
      // as non-terminal, treat the response as stale and drop it.
      const incomingStatus = Number(incomingClean?.status ?? 0);
      const incomingIsTerminal =
        incomingClean != null && ENDED_STATUSES.includes(incomingStatus);
      const incomingMatchesCanceled =
        state.canceledCleanId != null &&
        incomingClean != null &&
        String(incomingClean.id) === String(state.canceledCleanId);

      if (incomingMatchesCanceled && !incomingIsTerminal) {
        // Replica lag: server hasn't applied the cancel yet. Ignore the
        // response entirely — keep state.clean as null.
        if (action.payload?.server_time) {
          state.serverTimeOffset =
            new Date(action.payload.server_time).getTime() - Date.now();
        }
        return;
      }

      // Clear the latch once the server confirms the cancel landed
      // (either the clean is terminal, or it's absent entirely).
      if (
        state.canceledCleanId != null &&
        (incomingClean == null || incomingIsTerminal)
      ) {
        state.canceledCleanId = null;
      }

      const hasActiveWorker =
        Array.isArray(incomingClean?.clean_cleaners) &&
        incomingClean.clean_cleaners.some((c: any) =>
          [1, 3, 4, 7, 10, 11].includes(Number(c?.status)),
        );
      if (hasActiveWorker) state.shouldShowContactMeModal = false;

      // Raise only, never lower.
      if (incomingUnread > state.messageCount) {
        state.messageCount = incomingUnread;
      }

      if (action.payload?.server_time) {
        state.serverTimeOffset =
          new Date(action.payload.server_time).getTime() - Date.now();
      }

      // ── Terminal clean detection ──────────────────────────────────
      if (incomingIsTerminal) {
        // Promote into the rating flow if this is a "completed / ended"
        // status and the user hasn't already rated it.
        if (
          RATING_STATUSES.includes(incomingStatus) &&
          !(incomingClean as any)?.review_rating &&
          state.pendingRating == null
        ) {
          state.pendingRating = incomingClean.id;
          state.pendingTipCleanAmount = Number(incomingClean?.amount ?? 0);
        }

        // Never leave an ended clean in `state.clean` — that's what made
        // the HomeSheet re-render "matched" and block new bookings.
        state.clean = null;
        state.requestOppParty = null;
        state.amendRequest = null;
        state.amendRequestTime = null;
        state.cleanersLocation = null;
        return;
      }

      // ── Non-terminal clean ─────────────────────────────────────────
      if (incomingClean == null && state.shouldShowContactMeModal) {
        // preserve existing clean so the modal stays mounted
      } else {
        state.clean = incomingClean;
      }

      if (
        incomingClean?.clean_amend?.status === 0 &&
        !state.amendRequestTime
      ) {
        const now = Date.now() + (state.serverTimeOffset || 0);
        state.amendRequestTime = new Date(now).toISOString();
      }

      if (incomingClean?.clean_cleaners_status === 3 && !state.arrivedState) {
        state.arrivedState =
          incomingClean?.clean_cleaners_status_time?.['t3'] ??
          new Date().toISOString();
      } else if (
        incomingClean?.clean_cleaners_status !== 3 &&
        state.arrivedState
      ) {
        state.arrivedState = null;
      }
    });
    builder.addCase(getClean.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(cancelClean.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(cancelClean.fulfilled, (state) => {
      state.pending = false;
      // Latch the id being cancelled BEFORE clearing state.clean so any
      // in-flight getClean that lands later can be rejected by the
      // stale-cancel guard in getClean.fulfilled.
      state.canceledCleanId = state.clean?.id ?? null;
      state.clean = null;
      state.requestOppParty = null;
      state.cleanCanceled = true;
      state.shouldShowContactMeModal = false;
      state.messageCount = 0;
    });
    builder.addCase(cancelClean.rejected, (state) => {
      state.pending = false;
    });

    // ─────────────────────────────────────────────────────────────────
    // endClean.fulfilled — capture clean state BEFORE clearing it
    // ─────────────────────────────────────────────────────────────────
    // The prior version read state.clean AFTER setting it to null, which
    // lost the id and broke the tip/rating flow. Also don't clobber a
    // pendingRating that getClean.fulfilled may have already set from the
    // Pusher broadcast (which often arrives first for status 7/10).
    //
    builder.addCase(endClean.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(endClean.fulfilled, (state) => {
      state.pending = false;

      const endingClean = state.clean; // capture BEFORE clearing

      if (endingClean?.id != null && state.pendingRating == null) {
        state.pendingRating = endingClean.id;
        state.pendingTipCleanAmount = Number(endingClean?.amount ?? 0);
      }

      state.clean = null;
      state.requestOppParty = null;
      state.amendRequest = null;
      state.amendRequestTime = null;
      state.cleanersLocation = null;
      state.messageCount = 0;
      state.shouldShowContactMeModal = false;
    });
    builder.addCase(endClean.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(rateCleaner.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(rateCleaner.fulfilled, (state) => {
      state.pending = false;
      state.pendingRating = null;
      state.pendingTipCleanAmount = 0;
    });
    builder.addCase(rateCleaner.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(retryClean.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(retryClean.fulfilled, (state, action) => {
      state.pending = false;
      state.clean = action.payload ?? state.clean;
      state.shouldShowContactMeModal = false;
      // A retry means the user wants an active clean again — drop the latch.
      state.canceledCleanId = null;
    });
    builder.addCase(retryClean.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(contactMe.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(contactMe.fulfilled, (state) => {
      state.pending = false;
      state.shouldShowContactMeModal = false;
      state.clean = null;
      state.requestOppParty = null;
    });
    builder.addCase(contactMe.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(acceptAmend.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(acceptAmend.fulfilled, (state, action) => {
      state.pending = false;
      state.amendRequestTime = null;
      state.amendRequest = null;
      state.clean = action.payload ?? state.clean;
      state.shouldShowContactMeModal = false;
    });
    builder.addCase(acceptAmend.rejected, (state) => {
      state.pending = false;
    });

    builder.addCase(declineAmend.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(declineAmend.fulfilled, (state, action) => {
      state.pending = false;
      state.amendRequestTime = null;
      state.amendRequest = null;
      state.clean = action.payload ?? state.clean;
      state.shouldShowContactMeModal = false;
    });
    builder.addCase(declineAmend.rejected, (state) => {
      state.pending = false;
    });

    // ── Pagination ─────────────────────────────────────────────────────
    builder.addCase(getPaginatedItems.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(getPaginatedItems.fulfilled, (state) => {
      state.pending = false;
    });
    builder.addCase(getPaginatedItems.rejected, (state) => {
      state.pending = false;
    });
  },
});

export const {
  setUser,
  logout,
  clearJustLoggedOut,
  clearPending,
  setCleanerslocation,
  setPendingRatingFromNotification,
  clearPendingRatings,
  showContactMeModal,
  hideContactMeModal,
  setCompleteProfileStage,
  setServerTimeOffset,
  resetCleanRequest,
  clearCleanRequest,
  removeClean,
  updateClean,
  setAmendRequest,
  setRequestOppParty,
  resetCleanCanceled,
  incrementMessageCount,
  setMessageCount,
  decrementMessageCount,
} = userSlice.actions;

export default userSlice.reducer;