// /App.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  NavigationContainer,
  DefaultTheme,
} from '@react-navigation/native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Linking,
  View,
  Text,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  useFonts,
  Poppins_100Thin,
  Poppins_200ExtraLight,
  Poppins_300Light,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  Poppins_900Black,
} from '@expo-google-fonts/poppins';
import './fontScaling';

import { ThemeProvider } from './theme';
import { initI18n } from './i18n';
import { store } from './Customer/src/state/store';
import { setUser } from './Customer/src/state/slices/userSlice';
import { completeGoogleLogin } from './Customer/src/state/actions/onboarding/googleLogin';
import { navigationRef } from './Customer/src/navigation/navigationRef';
import { StoreSwitcher } from './store/rootStore';

import RootNavigator from './RootNavigator';
import UpdateApp from './updateApp';
import Toast from 'react-native-toast-message';

/* ── Debug URL banner ──────────────────────────────────────────── */

type DebugUrl = { url: string; time: string } | null;

const DebugUrlBanner: React.FC<{
  debug: DebugUrl;
  onDismiss: () => void;
}> = ({ debug, onDismiss }) => {
  if (!debug) return null;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(debug.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <Pressable
      onLongPress={onDismiss}
      style={{
        position: 'absolute',
        top: 56,
        left: 12,
        right: 12,
        zIndex: 99999,
        backgroundColor: 'rgba(0,0,0,0.9)',
        borderRadius: 12,
        padding: 12,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <Text style={{ color: '#7AFFB2', fontWeight: '700', fontSize: 12 }}>
          last URL @ {debug.time}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={copy} hitSlop={10}>
            <Text style={{ color: '#FFF', fontSize: 12 }}>
              {copied ? 'copied ✓' : 'copy'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onDismiss} hitSlop={10}>
            <Text style={{ color: '#F77', fontSize: 12 }}>dismiss</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text
        selectable
        style={{ color: '#FFF', fontSize: 11, fontFamily: 'monospace' }}
        numberOfLines={6}
      >
        {debug.url}
      </Text>
    </Pressable>
  );
};

/* ── AppInner ──────────────────────────────────────────────────── */
function AppInner({ debugUrl, onDismiss }: { debugUrl: DebugUrl; onDismiss: () => void }) {
  console.log('[🔍 AppInner] rendered');
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    (async () => {
      console.log('[🔍 AppInner] bootstrap effect started');
      const isLogged = await AsyncStorage.getItem('is_logged_in').catch(
        () => null,
      );
      if (isLogged === 'true') {
        const rawUser = await AsyncStorage.getItem('user').catch(() => null);
        if (rawUser) {
          try {
            store.dispatch(setUser(JSON.parse(rawUser)));
          } catch {}
        }
      }
      console.log('[🔍 AppInner] bootstrapped=true', { isLogged });
      setBootstrapped(true);
    })();
  }, []);

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: '#5B4BE6',
      background: '#FFFFFF',
      card: '#FFFFFF',
      text: '#1B1B22',
      border: '#ECEDF3',
      notification: '#E2506B',
    },
  };

  if (!bootstrapped) return null;
//      <DebugUrlBanner debug={debugUrl} onDismiss={onDismiss} />

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer ref={navigationRef} theme={navTheme}>
        <StatusBar style="dark" />
        <RootNavigator />
      </NavigationContainer>
      <UpdateApp />
      <Toast />
    </View>
  );
}

/* ── App ───────────────────────────────────────────────────────── */
export default function App() {
  const [fontsLoaded] = useFonts({
    'poppins-thin': Poppins_100Thin,
    'poppins-extralight': Poppins_200ExtraLight,
    'poppins-light': Poppins_300Light,
    poppins: Poppins_400Regular,
    'poppins-medium': Poppins_500Medium,
    'poppins-semibold': Poppins_600SemiBold,
    'poppins-bold': Poppins_700Bold,
    'poppins-extrabold': Poppins_800ExtraBold,
    'poppins-black': Poppins_900Black,
  });
  const [i18nReady, setI18nReady] = useState(false);
  const [debugUrl, setDebugUrl] = useState<DebugUrl>(null);
  const processedUrlsRef = useRef(new Set<string>());

  // ── Capture every incoming URL for debugging ───────────────────
  useEffect(() => {
    const record = (url: string | null) => {
      if (!url) return;
      const time = new Date().toLocaleTimeString();
      console.log('[🔍 incoming URL]', time, url);
      setDebugUrl({ url, time });
    };

    const sub = Linking.addEventListener('url', (e) => record(e.url));
    Linking.getInitialURL()
      .then((u) => {
        if (u) record(u);
      })
      .catch(() => {});
    return () => sub.remove();
  }, []);

  // ── Handle OAuth callback (auth-callback?...) ──────────────────
  useEffect(() => {
    const handleUrl = async (url: string | null) => {
      if (!url || !url.includes('auth-callback')) return;
      if (processedUrlsRef.current.has(url)) return;
      processedUrlsRef.current.add(url);

      try {
        const params = new URLSearchParams(url.split('?')[1] ?? '');
        const accessToken = params.get('access_token');
        const userParam = params.get('user');

        console.log('[🔍 auth-callback] access_token?', !!accessToken, 'user?', !!userParam);

        if (!accessToken || !userParam) {
          Alert.alert('Oops', 'Not authorized. Please try logging in again.');
          return;
        }

        let user: any;
        try {
          user = JSON.parse(userParam);
        } catch (e: any) {
          Alert.alert('User parse failed', String(e?.message ?? e));
          return;
        }

        console.log('[🔍 auth-callback] user role', {
          id: user?.id,
          role: user?.role,
          role_id: user?.role_id,
        });

        const result = await store.dispatch(
          completeGoogleLogin({ access_token: accessToken, user }),
        );

        await AsyncStorage.multiRemove(['is_logged_in', 'user', 'token']);
        await AsyncStorage.multiSet([
          ['is_logged_in', 'true'],
          ['user', JSON.stringify(user)],
          ['token', accessToken],
        ]);

        store.dispatch(setUser(user));

        if (!completeGoogleLogin.fulfilled.match(result)) {
          console.log('[OAUTH] API rejected login, user dispatched anyway');
        } else {
          console.log('[OAUTH] login success for user', user?.id, 'role_id', user?.role_id);
        }
      } catch (e: any) {
        Alert.alert('OAuth error', String(e?.message ?? e));
      }
    };

    const sub = Linking.addEventListener('url', (e) => void handleUrl(e.url));
    Linking.getInitialURL()
      .then((u) => {
        if (u) void handleUrl(u);
      })
      .catch(() => {});
    return () => sub.remove();
  }, []);

  // ── i18n ──────────────────────────────────────────────────────
  useEffect(() => {
    console.log('[🔍 App] initI18n started');
    initI18n().finally(() => {
      console.log('[🔍 App] initI18n finished');
      setI18nReady(true);
    });
  }, []);

  console.log('[🔍 App] render', { fontsLoaded, i18nReady });

  if (!fontsLoaded || !i18nReady) return null;

  console.log('[🔍 App] rendering tree');

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider>
          <StoreSwitcher>
            <AppInner
              debugUrl={debugUrl}
              onDismiss={() => setDebugUrl(null)}
            />
          </StoreSwitcher>
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}