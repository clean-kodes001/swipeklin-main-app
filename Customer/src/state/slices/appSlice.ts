// Customer/src/state/slices/appSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  themePreference: 'light' | 'dark' | 'system';
  language: 'en' | 'fr';
  hydrated: boolean;
}

const initialState: AppState = {
  themePreference: 'system',
  language: 'en',
  hydrated: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setThemePreference(
      state,
      action: PayloadAction<AppState['themePreference']>,
    ) {
      state.themePreference = action.payload;
    },
    setLanguage(state, action: PayloadAction<AppState['language']>) {
      state.language = action.payload;
    },
    hydrate(state, action: PayloadAction<Partial<AppState>>) {
      Object.assign(state, action.payload, { hydrated: true });
    },
  },
});

export const { setThemePreference, setLanguage, hydrate } = appSlice.actions;
export default appSlice.reducer;