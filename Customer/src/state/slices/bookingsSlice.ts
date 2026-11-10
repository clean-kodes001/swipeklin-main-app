// Customer/src/state/slices/bookingsSlice.ts
import { createSlice } from '@reduxjs/toolkit';

import { getBookings } from '../actions/bookings/getBookings';
import { getOneBooking } from '../actions/bookings/getOneBooking';
import { updateBooking } from '../actions/bookings/updateBooking';
import { editBookings } from '../actions/bookings/editBookings';
import { deleteBooking } from '../actions/bookings/deleteBooking';
import { cancelOccurrence } from '../actions/bookings/cancelOccurrence';
import { retryOccurrence } from '../actions/bookings/retryOccurrence';
import { getPaginatedItems } from '../actions/user/getPaginatedItems';

interface BookingsState {
  bookings: any[];
  bookingsData: any[] | null;
  bookingDetails: any;
  updatedBooking: any | null;
  pending: boolean;
  pendingDelete: boolean;
  pendingCancel: boolean;
  pendingRetry: boolean;
  allPending: boolean;
  error: string | null;
  success: boolean;
}

const initialState: BookingsState = {
  bookings: [],
  bookingsData: null,
  bookingDetails: {},
  updatedBooking: null,
  pending: false,
  pendingDelete: false,
  pendingCancel: false,
  pendingRetry: false,
  allPending: false,
  error: null,
  success: false,
};

const bookingsSlice = createSlice({
  name: 'bookings',
  initialState,
  reducers: {
    clearUpdatedBooking(state) {
      state.updatedBooking = null;
    },
    setBookings(state, action) {
      state.bookings = action.payload;
      state.bookingsData = action.payload?.data ?? null;
    },
  },
  extraReducers: builder => {
    builder.addCase(getBookings.pending, state => {
      state.allPending = true;
      state.error = null;
    });
    builder.addCase(getBookings.fulfilled, (state, action) => {
      state.bookings = action.payload;
      state.bookingsData = action.payload?.data ?? null;
      state.allPending = false;
      state.success = true;
    });
    builder.addCase(getBookings.rejected, (state, action) => {
      state.allPending = false;
      state.error = action.error?.message ?? 'bookings_failed';
    });

    builder.addCase(updateBooking.pending, state => {
      state.pending = true;
    });
    builder.addCase(updateBooking.fulfilled, (state, action) => {
      state.updatedBooking = action.payload;
      state.pending = false;
      state.success = true;
    });
    builder.addCase(updateBooking.rejected, state => {
      state.pending = false;
    });

    builder.addCase(editBookings.pending, state => {
      state.pending = true;
    });
    builder.addCase(editBookings.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
    builder.addCase(editBookings.rejected, state => {
      state.pending = false;
    });

    builder.addCase(deleteBooking.pending, state => {
      state.pendingDelete = true;
    });
    builder.addCase(deleteBooking.fulfilled, state => {
      state.pendingDelete = false;
      state.success = true;
    });
    builder.addCase(deleteBooking.rejected, state => {
      state.pendingDelete = false;
    });

    builder.addCase(cancelOccurrence.pending, state => {
      state.pendingCancel = true;
    });
    builder.addCase(cancelOccurrence.fulfilled, (state, action) => {
      state.updatedBooking = action.payload;
      state.pendingCancel = false;
      state.success = true;
    });
    builder.addCase(cancelOccurrence.rejected, state => {
      state.pendingCancel = false;
    });

    builder.addCase(retryOccurrence.pending, state => {
      state.pendingRetry = true;
    });
    builder.addCase(retryOccurrence.fulfilled, (state, action) => {
      state.updatedBooking = action.payload;
      state.pendingRetry = false;
      state.success = true;
    });
    builder.addCase(retryOccurrence.rejected, state => {
      state.pendingRetry = false;
    });

    builder.addCase(getOneBooking.pending, state => {
      state.pending = true;
    });
    builder.addCase(getOneBooking.fulfilled, (state, action) => {
      state.bookingDetails = action.payload;
      state.pending = false;
      state.success = true;
    });
    builder.addCase(getOneBooking.rejected, state => {
      state.pending = false;
    });

    builder.addCase(getPaginatedItems.pending, state => {
      state.pending = true;
    });
    builder.addCase(getPaginatedItems.rejected, state => {
      state.pending = false;
    });
    builder.addCase(getPaginatedItems.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
  },
});

export const { clearUpdatedBooking, setBookings } = bookingsSlice.actions;
export default bookingsSlice.reducer;