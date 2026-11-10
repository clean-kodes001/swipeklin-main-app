// Cleaner/store/reducer/userSlice.js
import { createSlice } from '@reduxjs/toolkit';

import { login } from '../actions/onboarding/login';
import { register } from '../actions/onboarding/register';
import { otpVerification } from '../actions/onboarding/otpVerification';
import { forgotPassword } from '../actions/onboarding/forgotPassword';
import { forgotPasswordSendOtp } from '../actions/onboarding/forgotPasswordSendOtp';
import { forgotPasswordReset } from '../actions/onboarding/forgotPasswordReset';
import { googleLoginAction, completeGoogleLogin } from '../actions/onboarding/googleLogin';
import { appleLoginAction } from '../actions/onboarding/appleLogin';
import { getProfile } from '../actions/profile/getProfile';
import { uploadProfile } from '../actions/profile/uploadProfile';
import { uploadDocument } from '../actions/profile/uploadDocument';
import { uploadTraining } from '../actions/profile/uploadTraining';
import { getOnboardingStatus } from '../actions/profile/getOnboardingStatus';
import { secureProfileEdit } from '../actions/profile/secureProfileEdit';
import { uploadUserProfile } from '../actions/profile/uploadUserProfile';
import { addPaymentAccount } from '../actions/profile/addPaymentAccount';
import { getPaymentAccount } from '../actions/profile/getPaymentAccount';
import { deletePaymentAccount } from '../actions/profile/deletePaymentAccount';
import { setDefaultPaymentAccount } from '../actions/profile/setDefaultPaymentAccount';
import { getClean } from '../actions/dashboard/getClean';
import { acceptClean } from '../actions/dashboard/acceptClean';
import { rejectClean } from '../actions/dashboard/rejectClean';
import { arrive } from '../actions/dashboard/arrive';
import { start } from '../actions/dashboard/start';
import { endClean } from '../actions/dashboard/endClean';
import { cancelClean } from '../actions/dashboard/cancelClean';
import { beginWalkThrough } from '../actions/dashboard/beginWalkThrough';
import { rejectWalkthrouh } from '../actions/dashboard/handleRejectWalkthrouh';
import { amend } from '../actions/dashboard/amend';
import { changeStatus } from '../actions/dashboard/changeStatus';
import { updateStatus } from '../actions/dashboard/updateStatus';
import { postLocationSample } from '../actions/dashboard/postLocationSample';
import { uploadPropertyImages } from '../actions/dashboard/uploadPropertyImages';
import { deletePropertyImage } from '../actions/dashboard/deletePropertyImage';
import { rateUser } from '../actions/dashboard/rateUser';
import { forgotPasswordOtpVerification } from '../actions/onboarding/forgotPOTPV';

// Statuses that mean the job is done and should trigger the rating flow.
const RATING_STATUSES = [7, 10];
// All terminal statuses — job is no longer active.
const ENDED_STATUSES = [5, 6, 7, 9, 10, 12];

const initialState = {
  // ── auth ───────────────────────────────────────────────
  user: null,
  pending: false,
  error: null,
  onboardingStatus: null,

  // ── clean flow ─────────────────────────────────────────
  clean: null,
  cleanRequest: null,
  acceptedCleanRequest: null,
  localTimeRequestCameIn: null,
  activeAmend: null,
  arrivedState: null,
  cleanStartedState: null,
  serverTimeOffset: 0,
  pendingRating: null,

  // ── location / monitoring ──────────────────────────────
  livePosition: null,
  monitoring: {
    awaySince: null,
    lastSampleAt: null,
    permissionState: null,
  },
  monitoringConfig: null,

  // ── photo uploads ──────────────────────────────────────
  photoUploads: {},
  deletingPropertyImage: false,

  // ── messaging (declared ONCE) ──────────────────────────
  messageCount: 0,

  // ── misc ───────────────────────────────────────────────
  notify: false,
  accountPending: false,
  payment: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    // ── auth ───────────────────────────────────────────
    setUser: (state, action) => {
      state.user = action.payload ?? null;
    },
    logOut: () => initialState,
    completeOnboarding: (state) => {
      state.user = null;
      state.onboardingStatus = null;
    },
    setOnboardingStatus: (state, action) => {
      state.onboardingStatus = action.payload ?? null;
    },
    setPendingRatingFromNotification: (state, action) => {
      state.pendingRating = action.payload ?? null;
    },
    setPendingRating: (state, action) => {
      state.pendingRating = action.payload ?? null;
    },
    clearPendingRatings: (state) => {
      state.pendingRating = null;
    },
    setServerTimeOffset: (state, action) => {
      state.serverTimeOffset = Number(action.payload) || 0;
    },
    setNotify: (state) => {
      state.notify = true;
    },
    resetNotify: (state) => {
      state.notify = false;
    },

    // ── clean flow ─────────────────────────────────────
    setMyCleanRequest: (state, action) => {
      state.cleanRequest = action.payload ?? null;
      state.localTimeRequestCameIn =
        action.payload?.timeOfMatch ?? new Date().toISOString();
    },
    resetCleanRequest: (state) => {
      state.cleanRequest = null;
      state.localTimeRequestCameIn = null;
      state.messageCount = 0;
    },
    resetEndCleanRequest: (state) => {
      state.acceptedCleanRequest = null;
      state.cleanRequest = null;
      state.clean = null;
      state.arrivedState = null;
      state.cleanStartedState = null;
      state.localTimeRequestCameIn = null;
      state.messageCount = 0;
    },
    setMyActiveClean: (state, action) => {
      state.acceptedCleanRequest = action.payload ?? null;
      state.arrivedState = action.payload?.status_time?.t3 ?? null;
      state.cleanStartedState = action.payload?.status_time?.t4 ?? null;
    },
    setActiveAmend: (state, action) => {
      state.activeAmend = action.payload ?? null;
    },
    setCleanArrivedState: (state, action) => {
      state.arrivedState = action.payload ?? null;
    },
    setCleanStartedState: (state, action) => {
      state.cleanStartedState = action.payload ?? null;
    },

    // ── location / monitoring ──────────────────────────
    setLivePosition: (state, action) => {
      state.livePosition = action.payload ?? null;
    },
    setPermissionState: (state, action) => {
      if (!state.monitoring) {
        state.monitoring = { awaySince: null, lastSampleAt: null, permissionState: null };
      }
      state.monitoring.permissionState = action.payload ?? null;
    },
    setMonitoringConfig: (state, action) => {
      state.monitoringConfig = action.payload ?? null;
    },

    // ── photo uploads ──────────────────────────────────
    setPhotoUploads: (state, action) => {
      state.photoUploads = action.payload ?? {};
    },
    markPhotoUnavailable: (state, action) => {
      const id = action.payload;
      if (id && state.photoUploads[id]) {
        state.photoUploads[id] = {
          ...state.photoUploads[id],
          status: 'failed',
          reasonKey: 'cleanDetails.photo_error_unavailable',
        };
      }
    },

    // ── messaging ──────────────────────────────────────
    setMessageCount: (state, action) => {
      state.messageCount = Number(action.payload) || 0;
    },
    incrementMessageCount: (state) => {
      state.messageCount = (state.messageCount || 0) + 1;
    },
    resetMessageCount: (state) => {
      state.messageCount = 0;
    },

    // ── online ─────────────────────────────────────────
    setUserOnlineStatus: (state, action) => {
      if (state.user) state.user.online = action.payload ? 1 : 0;
    },
  },

  extraReducers: (builder) => {
    // ── login ───────────────────────────────────────────
    builder
      .addCase(login.pending, (state) => {
        state.pending = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.pending = false;
        state.user = action.payload?.user ?? null;
        // Route correctly on first MainStack mount.
        if (action.payload?.onboardingStatus !== undefined) {
          state.onboardingStatus = action.payload.onboardingStatus;
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload?.message ?? 'Login failed';
      });

    // ── register ────────────────────────────────────────
    builder
      .addCase(register.pending, (state) => {
        state.pending = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.pending = false;
        if (action.payload?.user) state.user = action.payload.user;
        // Atomic: land onboardingStatus in the SAME dispatch as user so
        // RootNavigator.initialRouteName sees both on first MainStack render.
        if (action.payload?.onboardingStatus !== undefined) {
          state.onboardingStatus = action.payload.onboardingStatus;
        }
      })
      .addCase(register.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload?.message ?? 'Registration failed';
      });

    // ── otp verify ──────────────────────────────────────
    builder
      .addCase(otpVerification.pending, (state) => {
        state.pending = true;
      })
      .addCase(otpVerification.fulfilled, (state, action) => {
        state.pending = false;
        if (action.payload?.user) state.user = action.payload.user;
        // NEW: mirror register.fulfilled. The token branch of the
        // otpVerification thunk fetches onboardingStatus and returns it
        // alongside the user. Without this line, RootNavigator's
        // initialRouteName evaluates with onboardingStatus === null and
        // falls back to `Tabs`, skipping step1..step5 for new signups.
        if (action.payload?.onboardingStatus !== undefined) {
          state.onboardingStatus = action.payload.onboardingStatus;
        }
      })
      .addCase(otpVerification.rejected, (state) => {
        state.pending = false;
      });

    // ── forgot password ─────────────────────────────────
    builder
      .addCase(forgotPassword.pending, (state) => {
        state.pending = true;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(forgotPassword.rejected, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordSendOtp.pending, (state) => {
        state.pending = true;
      })
      .addCase(forgotPasswordSendOtp.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordSendOtp.rejected, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordReset.pending, (state) => {
        state.pending = true;
      })
      .addCase(forgotPasswordReset.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordReset.rejected, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordOtpVerification.pending, (state) => {
        state.pending = true;
      })
      .addCase(forgotPasswordOtpVerification.fulfilled, (state) => {
        state.pending = false;
      })
      .addCase(forgotPasswordOtpVerification.rejected, (state) => {
        state.pending = false;
      });

    // ── google / apple ──────────────────────────────────
    builder
      .addCase(googleLoginAction.pending, (state) => {
        state.pending = true;
      })
      .addCase(googleLoginAction.fulfilled, (state, action) => {
        state.pending = false;
        const payload = action.payload;
        // New shape: { user, token, onboardingStatus }. Fall back to plain
        // user for any older calls still returning a bare user object.
        const newUser = payload?.user ?? payload ?? null;
        state.user = newUser;
        if (payload?.onboardingStatus !== undefined) {
          state.onboardingStatus = payload.onboardingStatus;
        }
      })
      .addCase(googleLoginAction.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload?.message ?? 'Google login failed';
      })
      .addCase(completeGoogleLogin.fulfilled, (state, action) => {
        const payload = action.payload;
        const newUser = payload?.user ?? payload ?? null;
        if (newUser) state.user = newUser;
        if (payload?.onboardingStatus !== undefined) {
          state.onboardingStatus = payload.onboardingStatus;
        }
      })
      .addCase(appleLoginAction.pending, (state) => {
        state.pending = true;
      })
      .addCase(appleLoginAction.fulfilled, (state, action) => {
        state.pending = false;
        state.user = action.payload ?? null;
      })
      .addCase(appleLoginAction.rejected, (state) => {
        state.pending = false;
      });

    // ── getProfile ──────────────────────────────────────
    builder
      .addCase(getProfile.pending, (state) => {
        state.pending = true;
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.pending = false;
        if (action.payload?.id) state.user = action.payload;
      })
      .addCase(getProfile.rejected, (state) => {
        state.pending = false;
      });

    // ── profile edits ───────────────────────────────────
    builder
      .addCase(uploadProfile.fulfilled, (state, action) => {
        if (action.payload?.id) state.user = action.payload;
      })
      .addCase(uploadUserProfile.fulfilled, (state, action) => {
        if (action.payload?.id) state.user = action.payload;
      })
      .addCase(secureProfileEdit.fulfilled, (state, action) => {
        if (action.payload?.id) state.user = action.payload;
      })
      .addCase(uploadDocument.fulfilled, (state) => {})
      .addCase(uploadTraining.fulfilled, (state, action) => {
        if (action.payload?.user) state.user = action.payload.user;
      });

    // ── onboarding status ───────────────────────────────
    builder
      .addCase(getOnboardingStatus.pending, (state) => {})
      .addCase(getOnboardingStatus.fulfilled, (state, action) => {
        state.onboardingStatus = action.payload ?? null;
        const trainingStatus = action.payload?.training_status;
        if (state.user) {
          state.user.document = state.user.document ?? {};
          state.user.document.training_status = trainingStatus;
        }
        const config = action.payload?.monitoring_config;
        if (config) state.monitoringConfig = config;
        const offset = action.payload?.server_time_offset;
        if (typeof offset === 'number') state.serverTimeOffset = offset;
      })
      .addCase(getOnboardingStatus.rejected, (state) => {});

    // ── getClean ────────────────────────────────────────
    builder
      .addCase(getClean.pending, (state) => {})
      .addCase(getClean.fulfilled, (state, action) => {
        const payload = action.payload ?? {};
        const clean = payload.clean ?? null;

        state.clean = clean;

        if (clean && clean.status === 0 && clean.clean) {
          state.cleanRequest = { ...clean.clean, timeOfMatch: clean.created_at };
          state.localTimeRequestCameIn = clean.created_at;
        } else {
          state.cleanRequest = null;
          state.localTimeRequestCameIn = null;
        }

        const status = Number(clean?.status ?? 0);
        const isTerminal = clean != null && ENDED_STATUSES.includes(status);

        if (isTerminal) {
          if (
            RATING_STATUSES.includes(status) &&
            !clean?.review_rating &&
            state.pendingRating == null
          ) {
            state.pendingRating = clean.id;
          }
          state.acceptedCleanRequest = null;
          state.arrivedState = null;
          state.cleanStartedState = null;
          state.clean = null;
          state.cleanRequest = null;
          state.localTimeRequestCameIn = null;
          state.messageCount = 0;
        } else if (clean && [1, 3, 4].includes(status)) {
          state.acceptedCleanRequest = clean;
          state.arrivedState = clean?.status_time?.t3 ?? null;
          state.cleanStartedState = clean?.status_time?.t4 ?? null;
        } else if (clean === null) {
          state.acceptedCleanRequest = null;
          state.arrivedState = null;
          state.cleanStartedState = null;
        }

        const config = payload.monitoring_config;
        if (config) state.monitoringConfig = config;
        const offset = payload.server_time_offset;
        if (typeof offset === 'number') state.serverTimeOffset = offset;

        const serverMessageCount = payload.unread_chat_count;
        if (typeof serverMessageCount === 'number') {
          state.messageCount =
            serverMessageCount > (state.messageCount || 0)
              ? serverMessageCount
              : state.messageCount;
        }

        if (payload.pending_rating != null) {
          state.pendingRating = payload.pending_rating;
        }
      })
      .addCase(getClean.rejected, (state) => {});

    // ── acceptClean ─────────────────────────────────────
    builder
      .addCase(acceptClean.pending, (state) => {
        state.pending = true;
      })
      .addCase(acceptClean.fulfilled, (state, action) => {
        state.pending = false;
        const clean = action.payload ?? {};
        state.acceptedCleanRequest = clean;
        state.cleanRequest = null;
        state.localTimeRequestCameIn = null;
        state.arrivedState = clean?.status_time?.t3 ?? null;
        state.cleanStartedState = clean?.status_time?.t4 ?? null;

        if (clean?.images_time?.start) {
          state.clean = { ...(state.clean || {}), images_time: clean.images_time };
        }
      })
      .addCase(acceptClean.rejected, (state) => {
        state.pending = false;
      });

    // ── rejectClean ─────────────────────────────────────
    builder
      .addCase(rejectClean.pending, (state) => {
        state.pending = true;
      })
      .addCase(rejectClean.fulfilled, (state) => {
        state.pending = false;
        state.cleanRequest = null;
        state.localTimeRequestCameIn = null;
      })
      .addCase(rejectClean.rejected, (state) => {
        state.pending = false;
      });

    // ── arrive / start / end / cancel ───────────────────
    builder
      .addCase(arrive.fulfilled, (state, action) => {
        const clean = action.payload ?? {};
        state.acceptedCleanRequest = clean;
        state.arrivedState = clean?.status_time?.t3 ?? new Date().toISOString();

        if (clean?.images_time?.start) {
          state.clean = { ...(state.clean || {}), images_time: clean.images_time };
          if (state.cleanRequest) {
            state.cleanRequest = {
              ...state.cleanRequest,
              images_time: clean.images_time,
            };
          }
        }
      })
      .addCase(start.fulfilled, (state, action) => {
        const clean = action.payload ?? {};
        state.acceptedCleanRequest = clean;
        state.cleanStartedState = clean?.status_time?.t4 ?? new Date().toISOString();

        if (clean?.images_time?.start) {
          state.clean = { ...(state.clean || {}), images_time: clean.images_time };
          if (state.cleanRequest) {
            state.cleanRequest = {
              ...state.cleanRequest,
              images_time: clean.images_time,
            };
          }
        }
      })
      .addCase(endClean.fulfilled, (state) => {
        const endingClean = state.acceptedCleanRequest ?? state.clean;
        if (endingClean?.id != null && state.pendingRating == null) {
          state.pendingRating = endingClean.id;
        }
        state.acceptedCleanRequest = null;
        state.arrivedState = null;
        state.cleanStartedState = null;
        state.clean = null;
        state.messageCount = 0;
      })
      .addCase(cancelClean.fulfilled, (state) => {
        state.acceptedCleanRequest = null;
        state.arrivedState = null;
        state.cleanStartedState = null;
        state.clean = null;
        state.messageCount = 0;
      })
      .addCase(rejectWalkthrouh.fulfilled, (state) => {
        state.acceptedCleanRequest = null;
        state.arrivedState = null;
        state.cleanStartedState = null;
        state.clean = null;
        state.messageCount = 0;
      });

    // ── walk-through ────────────────────────────────────
    builder.addCase(beginWalkThrough.fulfilled, (state, action) => {
      const clean = action.payload ?? {};

      const imagesTime = clean?.images_time ?? {
        start: new Date().toISOString(),
      };

      state.clean = { ...(state.clean || {}), images_time: imagesTime };

      state.cleanRequest = {
        ...(state.cleanRequest || {}),
        images_time: imagesTime,
      };

      if (state.acceptedCleanRequest?.clean) {
        state.acceptedCleanRequest = {
          ...state.acceptedCleanRequest,
          clean: {
            ...state.acceptedCleanRequest.clean,
            images_time: imagesTime,
          },
        };
      }

      if (state.acceptedCleanRequest) {
        state.acceptedCleanRequest = {
          ...state.acceptedCleanRequest,
          images_time: state.acceptedCleanRequest.images_time ?? imagesTime,
        };
      }
    });

    // ── amend ───────────────────────────────────────────
    builder.addCase(amend.fulfilled, (state, action) => {
      if (action.payload) {
        state.activeAmend = action.payload;
      }
    });

    // ── online status ───────────────────────────────────
    builder
      .addCase(changeStatus.fulfilled, (state, action) => {
        if (action.payload?.id) {
          state.user = { ...(state.user || {}), ...action.payload };
        }
      })
      .addCase(updateStatus.fulfilled, (state, action) => {
        if (action.payload?.id) {
          state.user = { ...(state.user || {}), ...action.payload };
        }
      });

    // ── location sample ─────────────────────────────────
    builder.addCase(postLocationSample.fulfilled, (state, action) => {
      const config = action.payload?.monitoring_config;
      if (config) state.monitoringConfig = config;
      const offset = action.payload?.server_time_offset;
      if (typeof offset === 'number') state.serverTimeOffset = offset;
    });

    // ── photo uploads ───────────────────────────────────
    builder
      .addCase(uploadPropertyImages.pending, (state, action) => {
        const localId = action.meta?.arg?.localId;
        const uri = action.meta?.arg?.uri;
        const capturePosition = action.meta?.arg?.capturePosition;
        if (localId) {
          state.photoUploads[localId] = {
            localId,
            uri,
            capturePosition,
            status: 'uploading',
          };
        }
      })
      .addCase(uploadPropertyImages.fulfilled, (state, action) => {
        const { localId, clean } = action.payload ?? {};
        if (localId) {
          state.photoUploads[localId] = {
            ...state.photoUploads[localId],
            status: 'saved',
          };
        }
        if (clean && state.acceptedCleanRequest?.id === clean.id) {
          state.acceptedCleanRequest = clean;
        }
      })
      .addCase(uploadPropertyImages.rejected, (state, action) => {
        const localId = action.payload?.localId ?? action.meta?.arg?.localId;
        const reason = action.payload?.message;
        if (localId) {
          state.photoUploads[localId] = {
            ...state.photoUploads[localId],
            status: 'failed',
            reasonText: reason,
          };
        }
      });

    builder.addCase(deletePropertyImage.pending, (state) => {
      state.deletingPropertyImage = true;
    });
    builder.addCase(deletePropertyImage.fulfilled, (state, action) => {
      state.deletingPropertyImage = false;
      const clean = action.payload ?? {};
      if (clean && state.acceptedCleanRequest?.id === clean.id) {
        state.acceptedCleanRequest = clean;
      }
    });
    builder.addCase(deletePropertyImage.rejected, (state) => {
      state.deletingPropertyImage = false;
    });

    // ── rating ──────────────────────────────────────────
    builder.addCase(rateUser.fulfilled, (state) => {
      state.pendingRating = null;
      state.messageCount = 0;
    });

    // ── payment accounts ────────────────────────────────
    builder
      .addCase(getPaymentAccount.fulfilled, (state, action) => {
        state.payment = action.payload ?? null;
      })
      .addCase(addPaymentAccount.pending, (state) => {
        state.accountPending = true;
      })
      .addCase(addPaymentAccount.fulfilled, (state) => {
        state.accountPending = false;
      })
      .addCase(addPaymentAccount.rejected, (state) => {
        state.accountPending = false;
      })
      .addCase(deletePaymentAccount.fulfilled, (state, action) => {
        const id = action.meta?.arg?.id;
        if (state.payment?.bank_accounts && id) {
          state.payment.bank_accounts = state.payment.bank_accounts.filter(
            (b) => b.id !== id,
          );
        }
      })
      .addCase(setDefaultPaymentAccount.fulfilled, (state, action) => {
        const id = action.meta?.arg?.id;
        if (state.payment?.bank_accounts && id) {
          state.payment.bank_accounts = state.payment.bank_accounts.map((b) => ({
            ...b,
            is_default: b.id === id,
          }));
        }
      });
  },
});

export const {
  setUser,
  logOut,
  completeOnboarding,
  setOnboardingStatus,
  setPendingRatingFromNotification,
  setPendingRating,
  clearPendingRatings,
  setServerTimeOffset,
  setNotify,
  resetNotify,
  setMyCleanRequest,
  resetCleanRequest,
  resetEndCleanRequest,
  setMyActiveClean,
  setActiveAmend,
  setCleanArrivedState,
  setCleanStartedState,
  setLivePosition,
  setPermissionState,
  setMonitoringConfig,
  setPhotoUploads,
  markPhotoUnavailable,
  setMessageCount,
  incrementMessageCount,
  resetMessageCount,
  setUserOnlineStatus,
} = userSlice.actions;

export default userSlice.reducer;