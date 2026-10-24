// src/state/slices/bookingSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Booking } from '../../domain/models/booking';

interface BookingState {
  bookings: Booking[];
  selectedId: string | null;
}

const initialState: BookingState = { bookings: [], selectedId: null };

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    setBookings(state, action: PayloadAction<Booking[]>) {
      state.bookings = action.payload;
    },
    selectBooking(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
    },
  },
});

export const { setBookings, selectBooking } = bookingSlice.actions;
export default bookingSlice.reducer;