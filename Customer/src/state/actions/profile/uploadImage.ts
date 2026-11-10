// Customer/src/state/actions/profile/uploadImage.ts
import { createAsyncThunk } from '@reduxjs/toolkit';

export const uploadImage = createAsyncThunk<
  { nextStage: number; avatar: any },
  { navigation: any; data: { avatar?: any; localAvatar?: any }; nextPage: string }
>('user/uploadImage', async ({ navigation, data, nextPage }) => {
  navigation.navigate(nextPage, { avatar: data?.avatar });
  return { nextStage: 3, avatar: data?.localAvatar ?? null };
});