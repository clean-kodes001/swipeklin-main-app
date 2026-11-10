// Cleaner/store/actions/dashboard/changeStatus.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ONLINE } from '../../../config/apis';
import { Client } from '../../../config/client';
import { setUserOnlineStatus } from '../../reducer/userSlice';



/**
 * Toggles the cleaner's online/offline state on the backend.
 *
 * IMPORTANT: this thunk now dispatches `setUserOnlineStatus(...)` into the
 * Redux user slice:
 *   • optimistically BEFORE the request — so the UI (Online button, profile
 *     chip, bottom-sheet status) flips immediately and doesn't wait on the
 *     network round-trip.
 *   • again AFTER the request with the server's canonical value — so any
 *     server-side rule (auto-offline because too many rejections, region
 *     restrictions, admin force-offline, etc.) wins in the end.
 *
 * Previous behaviour: it returned `user` from the async payload but never
 * dispatched, so `state.user.user.online` stayed stale and the "Go Online /
 * Go Offline" button appeared stuck. That is the bug this file fixes.
 */
export const changeStatus = createAsyncThunk('user/changeStatus', async ({ data, cb }, { dispatch, rejectWithValue }) => {
  const previousOnline = data?.online === 1 ? 0 : 1;

  // 1) Optimistic — flip local state now so the button is responsive.
  dispatch(setUserOnlineStatus(data.online));

  try {
    const {
      data: { user },
    } = await Client({
      method: 'POST',
      path: ONLINE,
      data,
    });

    console.log('✅ changeStatus SUCCESS:', {
      userId: user?.id,
      online: user?.online,
      current_position: data?.current_position,
    });

    // 2) Canonical — trust the server's value if it disagrees with what we sent.
    if (user && typeof user.online !== 'undefined') {
      dispatch(setUserOnlineStatus(user.online));
    }

    if (cb) cb();
    return user;
  } catch (error) {
    console.warn('changeStatus error:', error);

    // 3) Roll back the optimistic flip so the UI doesn't lie when the API
    //    rejects the change (401, 422, network drop, etc.).
    dispatch(setUserOnlineStatus(previousOnline));

    // Surface the error to callers so they can toast / retry. Returning
    // `undefined` (old behaviour) hid every failure.
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Could not update online status.';
    return rejectWithValue(message);
  }
});