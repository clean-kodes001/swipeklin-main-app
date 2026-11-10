// Cleaner/components/Buttons/Online.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { FontAwesome, Feather } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import { setUserOnlineStatus } from '../../store/reducer/userSlice';

interface Props {
  /** Optional override for tests/preview; if not provided reads from Redux. */
  online?: boolean;
  handleGoOffline?: () => void;
  handleGoOnline?: () => void;
  /** True while the network call is in flight. */
  busy?: boolean;
}

const Online: React.FC<Props> = ({
  online: onlineProp,
  handleGoOffline,
  handleGoOnline,
  busy = false,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, radius } = theme;

  // ⚠️ FIX: read from the store inside the component — the previous version
  // depended on a prop that wasn't updating because `changeStatus` didn't
  // dispatch `setUserOnlineStatus` on success. Subscribing here means the
  // button flips the moment Redux state changes.
  const storeUser = useSelector((s: any) => s.user?.user);
  const online = onlineProp !== undefined ? onlineProp : !!storeUser?.online;

  // Animated colour crossfade between online/offline states
  const anim = useRef(new Animated.Value(online ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: online ? 1 : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [online, anim]);

  const bg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.success, colors.surfaceMuted],
  });

  const labelColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#FFFFFF', colors.textPrimary],
  });

  const onPress = online ? handleGoOffline : handleGoOnline;

  return (
    <View style={{ marginHorizontal: 18, marginTop: 8, marginBottom: 4 }}>
      <Pressable
        onPress={busy ? undefined : onPress}
        disabled={busy}
        android_ripple={{ color: 'rgba(255,255,255,0.15)', borderless: false }}
        style={({ pressed }) => ({
          height: 56,
          borderRadius: 28,
          overflow: 'hidden',
          opacity: busy ? 0.7 : pressed ? 0.9 : 1,
        })}
      >
        <Animated.View
          style={{
            flex: 1,
            backgroundColor: bg,
            borderRadius: 28,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 20,
            gap: 10,
            borderWidth: 1,
            borderColor: online ? colors.border : 'transparent',
          }}
        >
          {/* Status icon — pulsing when offline waiting to go online */}
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: online
                ? colors.surfaceMuted
                : 'rgba(255,255,255,0.2)',
            }}
          >
            {busy ? (
              <Feather
                name="loader"
                size={14}
                color={online ? colors.textPrimary : '#FFFFFF'}
              />
            ) : (
              <FontAwesome
                name={online ? 'circle-o' : 'dot-circle-o'}
                size={16}
                color={online ? colors.textPrimary : '#FFFFFF'}
              />
            )}
          </View>

          <Animated.Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: labelColor,
              fontFamily: theme.fonts.semibold,
            }}
          >
            {online
              ? t('cleanerOnlineButton.go_offline', { defaultValue: 'Go Offline' })
              : t('cleanerOnlineButton.go_online', { defaultValue: 'Go Online' })}
          </Animated.Text>
        </Animated.View>
      </Pressable>

      {/* Helper caption under the button */}
      <Text
        variant="caption"
        color="textMuted"
        align="center"
        style={{ marginTop: 8, fontSize: 11 }}
      >
        {online
          ? 'You are visible to customers in your area'
          : 'Tap to start receiving clean requests'}
      </Text>
    </View>
  );
};

export default Online;

// Keep the old Blink export for any leftover imports — routes to PulsingStatus
export { default as Blink } from './PulsingStatus';