// Cleaner/ui/VideoPlayer.tsx
import React, { useMemo, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props {
  uri: string;
  /** Fires when the video reaches the end */
  onFinish?: () => void;
  /** Fires on playback error */
  onError?: (message: string) => void;
  /** Optional height; default aspect 16:9 */
  height?: number;
  style?: StyleProp<ViewStyle>;
  /** Autoplay (may be blocked on some platforms without user gesture) */
  autoPlay?: boolean;
  /** Show the small post-finish button (legacy parity with old VideoPlayer) */
  showContinueButton?: boolean;
  onContinue?: () => void;
}

export const VideoPlayer: React.FC<Props> = ({
  uri,
  onFinish,
  onError,
  height,
  style,
  autoPlay = false,
  showContinueButton = true,
  onContinue,
}) => {
  const { theme } = useTheme();
  const webRef = useRef<WebView>(null);

  const [finished, setFinished] = React.useState(false);

  const html = useMemo(() => {
    const bg = theme.colors.background;
    return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
    <style>
      html, body { margin: 0; padding: 0; background: ${bg}; height: 100%; }
      video { width: 100%; height: 100%; object-fit: contain; background: ${bg}; }
    </style>
  </head>
  <body>
    <video
      id="v"
      src="${uri}"
      playsinline
      webkit-playsinline
      ${autoPlay ? 'autoplay muted' : ''}
      controls
      preload="metadata"
    ></video>
    <script>
      var v = document.getElementById('v');
      v.addEventListener('ended', function () {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ended' }));
      });
      v.addEventListener('error', function (e) {
        var msg = (v.error && v.error.message) || (e && e.message) || 'playback error';
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: msg }));
      });
    </script>
  </body>
</html>`;
  }, [uri, theme.colors.background, autoPlay]);

  const handleMessage = (e: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(e.nativeEvent.data);
      if (data.type === 'ended') {
        setFinished(true);
        onFinish?.();
      } else if (data.type === 'error') {
        onError?.(data.message ?? 'unknown error');
      }
    } catch {}
  };

  return (
    <View style={style}>
      <View
        style={{
          height: height ?? 220,
          borderRadius: theme.radius.md,
          overflow: 'hidden',
          backgroundColor: theme.colors.background,
        }}
      >
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html }}
          onMessage={handleMessage}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={!autoPlay}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          style={{ backgroundColor: theme.colors.background }}
        />
      </View>

      {showContinueButton && finished ? (
        <View style={{ marginTop: theme.spacing.md }}>
          <Text variant="bodySmall" color="textMuted" align="center" style={{ marginBottom: 8 }}>
            Video completed
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default VideoPlayer;