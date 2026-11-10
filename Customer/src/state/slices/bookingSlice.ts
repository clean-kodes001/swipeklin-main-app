// Customer/src/state/slices/bookingsSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface BookingsState {
  bookings: any[];
  bookingsData: any[] | null;
  updatedBooking: any | null;
  pending: boolean;
  pendingDelete: boolean;
  pendingCancel: boolean;
  pendingRetry: boolean;
  allPending: boolean;
  error: string | null;
}

const initialState: BookingsState = {
  bookings: [],
  bookingsData: null,
  updatedBooking: null,
  pending: false,
  pendingDelete: false,
  pendingCancel: false,
  pendingRetry: false,
  allPending: false,
  error: null,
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
});

export const { clearUpdatedBooking, setBookings } = bookingsSlice.actions;
export default bookingsSlice.reducer;