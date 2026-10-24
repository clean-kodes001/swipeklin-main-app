// src/components/Onboarding/Splash.tsx
import React, { useEffect } from 'react';
import { View, StatusBar } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import type { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export const Splash: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Onboard'), 1800);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Image
        source={require('../../../../assets/images/logo-white.png')}
        style={{ width: 200, height: 200 }}
        contentFit="contain"
        transition={200}
      />
    </View>
  );
};

export default Splash;