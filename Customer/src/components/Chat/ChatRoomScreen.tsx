// Customer/src/components/Chat/ChatRoomScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableOpacity,
  Modal,
  Image,
  Pressable,
  Dimensions,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useDispatch, useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '@ui';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getChat } from '../../state/actions/chats/getChats';
import { postChat } from '../../state/actions/chats/postChat';
import { useChatSocket } from '../../lib/socket/useChatSocket';
import { processError } from '../../lib/feedback/processError';
import { setMessageCount } from '../../state/slices/userSlice';

import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import ChatNotif from './ChatNotif';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ChatRoom'>;

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const bucketFor = (
  iso: string,
  t: (k: string, o?: { defaultValue?: string }) => string,
): string => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (sameDay(d, today))
    return t('chat.date_today', { defaultValue: 'Today' });
  if (sameDay(d, yesterday))
    return t('chat.date_yesterday', { defaultValue: 'Yesterday' });
  return d.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
};

function ImageViewer({
  uri,
  onClose,
}: {
  uri: string | null;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={!!uri}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.92)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {uri && (
          <Image
            source={{ uri }}
            style={{ width: SCREEN_W, height: SCREEN_H * 0.7 }}
            resizeMode="contain"
          />
        )}
      </Pressable>
    </Modal>
  );
}

// IDs arrive as either numbers (server) or strings (Redux). Compare as strings
// so a mixed pair (`42` vs `"42"`) never breaks "is this mine?".
const sameId = (a: any, b: any) =>
  a != null && b != null && String(a) === String(b);

// A "system" message is one the backend emitted, not a person typing.
// It has sender_id 0 (older payloads) or sender == null (newer payloads).
// Rendered as a centered ChatNotif pill, never as a chat bubble.
const isSystemMessage = (m: any): boolean =>
  !m ||
  (m.sender_id != null && Number(m.sender_id) === 0) ||
  m.sender == null;

interface LocalMessage {
  id: string;
  message: string;
  type: 'text' | 'image';
  sender_id: any;
  sender: { id: any; name?: string };
  created_at: string;
  status: 'sending' | 'sent' | 'failed';
  /** For failed sends, the payload needed to retry. */
  retryPayload?: { payload?: { message: string }; image?: any };
}

export default function ChatRoomScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, typography } = theme as any;
  const insets = useSafeAreaInsets();

  const clean = useSelector((s: RootState) => s.user.clean);
  const user = useSelector((s: RootState) => s.user.user);
  const { chats } = useSelector((s: RootState) => s.chat);

  const [localExtras, setLocalExtras] = useState<LocalMessage[]>([]);
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const listRef = useRef<FlatList<any>>(null);

  useEffect(() => {
    dispatch(getChat());
    // Opening the room means the user is reading — clear the badge.
    dispatch(setMessageCount(0));
  }, [dispatch]);

  const cleanId = clean?.id ?? route.params.bookingId;

  useChatSocket(cleanId, incoming => {
    if (sameId(incoming?.user?.id, user?.id)) return;
    setLocalExtras(prev => [
      ...prev,
      {
        id: `local_${Date.now()}`,
        message: incoming?.message?.message,
        type: (incoming?.message?.type as any) ?? 'text',
        sender_id: incoming?.user?.id,
        sender: { id: incoming?.user?.id, name: incoming?.user?.name },
        created_at: new Date().toISOString(),
        status: 'sent',
      },
    ]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  });

  // Drop local optimistic entries once the corresponding server row arrives.
  // `getChat` replaces `chats` wholesale with the server list; we keep only
  // the local entries that the server doesn't yet have. Match on
  // (sender_id, message text, ~2s created_at window) for text, and on
  // (sender_id, image_uri suffix) for images — server stores images under a
  // CDN URL while the optimistic entry carries the local file:// URI, so
  // images can't be matched exactly. Those fall out on the next refetch.
  const dedupedExtras = useMemo(() => {
    const server = Array.isArray(chats) ? chats : [];
    const stillPending = localExtras.filter(local => {
      if (local.status === 'failed') return true;
      if (local.status === 'sending') return true;
      // Sent-and-still-local: only drop if the server has something recent
      // from the same sender.
      const serverHasIt = server.some((s: any) => {
        if (!sameId(s.sender_id, local.sender_id)) return false;
        if (local.type === 'image') return false; // images: leave to next refetch
        return (
          String(s.message ?? '') === String(local.message ?? '') &&
          Math.abs(
            new Date(s.created_at).getTime() -
              new Date(local.created_at).getTime(),
          ) < 2000
        );
      });
      return !serverHasIt;
    });
    return stillPending;
  }, [chats, localExtras]);

  const combined = useMemo(() => {
    const base = Array.isArray(chats) ? chats : [];
    return [...base, ...dedupedExtras];
  }, [chats, dedupedExtras]);

  const sendText = async (text: string) => {
    const id = `local_${Date.now()}`;
    const optimistic: LocalMessage = {
      id,
      message: text,
      type: 'text',
      sender_id: user?.id,
      sender: { id: user?.id, name: user?.name },
      created_at: new Date().toISOString(),
      status: 'sending',
      retryPayload: { payload: { message: text } },
    };
    setLocalExtras(prev => [...prev, optimistic]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    try {
      await dispatch(postChat({ payload: { message: text } })).unwrap();
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'sent' as const } : m)),
      );
    } catch (err) {
      processError(err);
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'failed' as const } : m)),
      );
    }
  };

  const retryLocal = async (local: LocalMessage) => {
    if (!local.retryPayload) return;
    const id = local.id;
    setLocalExtras(prev =>
      prev.map(m => (m.id === id ? { ...m, status: 'sending' as const } : m)),
    );
    try {
      await dispatch(postChat(local.retryPayload)).unwrap();
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'sent' as const } : m)),
      );
    } catch (err) {
      processError(err);
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'failed' as const } : m)),
      );
    }
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('chat.permission_needed_title', {
          defaultValue: 'Permission needed',
        }),
        t('chat.permission_needed_body', {
          defaultValue:
            'Allow photo access in Settings to send photos in chat.',
        }),
        [
          { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
          {
            text: t('common.open_settings', { defaultValue: 'Open Settings' }),
            onPress: () => Linking.openSettings().catch(() => {}),
          },
        ],
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: false,
    });
    if (result.canceled || !result.assets?.[0]?.uri) return;
    const asset = result.assets[0];

    const image = {
      uri: asset.uri,
      name: asset.fileName ?? 'chat.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    };

    const id = `local_${Date.now()}`;
    const optimistic: LocalMessage = {
      id,
      message: asset.uri,
      type: 'image',
      sender_id: user?.id,
      sender: { id: user?.id, name: user?.name },
      created_at: new Date().toISOString(),
      status: 'sending',
      retryPayload: { image },
    };
    setLocalExtras(prev => [...prev, optimistic]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      await dispatch(postChat({ image })).unwrap();
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'sent' as const } : m)),
      );
    } catch (err) {
      processError(err);
      setLocalExtras(prev =>
        prev.map(m => (m.id === id ? { ...m, status: 'failed' as const } : m)),
      );
    }
  };

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
      },
    );
    return () => showSub.remove();
  }, []);

  type Row =
    | { type: 'date'; key: string; label: string }
    | { type: 'notif'; key: string; label: string }
    | {
        type: 'msg';
        key: string;
        data: any;
        isMine: boolean;
        showAvatar: boolean;
        isFirstInGroup: boolean;
        localStatus?: 'sending' | 'sent' | 'failed';
        localId?: string;
      };

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    let lastBucket: string | null = null;

    combined.forEach((m, index) => {
      // ── System message ────────────────────────────────────────────
      // sender_id 0 / sender null → centered ChatNotif pill, not a bubble.
      // Also resets lastBucket so the next real message emits its own date
      // separator, mirroring the old app.
      if (isSystemMessage(m)) {
        if (m?.message) {
          out.push({
            type: 'notif',
            key: `notif_${m.id ?? index}`,
            label: String(m.message),
          });
          lastBucket = null;
        }
        return;
      }

      // ── Date bucket ───────────────────────────────────────────────
      const bucket = bucketFor(m.created_at ?? new Date().toISOString(), t);
      if (bucket !== lastBucket) {
        out.push({
          type: 'date',
          key: `date_${bucket}_${index}`,
          label: bucket,
        });
        lastBucket = bucket;
      }

      // ── Regular message bubble ────────────────────────────────────
      const prev = combined[index - 1];
      const isMine = sameId(m.sender_id, user?.id);
      const showAvatar =
        !isMine && (!prev || !sameId(prev.sender_id, m.sender_id));
      const isFirstInGroup = !prev || !sameId(prev.sender_id, m.sender_id);
      out.push({
        type: 'msg',
        key: String(m.id ?? `k_${index}`),
        data: m,
        isMine,
        showAvatar,
        isFirstInGroup,
        localStatus: (m as LocalMessage).status,
        localId: (m as LocalMessage).retryPayload ? m.id : undefined,
      });
    });
    return out;
  }, [combined, user?.id, t]);

  const findLocalById = (id?: string) =>
    id ? localExtras.find(m => m.id === id) ?? null : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        onLayout={e => setHeaderHeight(e.nativeEvent.layout.height)}
        style={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: typography?.fontFamilyMedium,
              fontSize: 15,
              fontWeight: '500',
              color: colors.textPrimary,
            }}
          >
            {clean?.clean_cleaners?.[0]?.user?.first_name ??
              t('chat.cleaner_fallback', { defaultValue: 'Cleaner' })}
          </Text>
          <Text
            style={{
              fontFamily: typography?.fontFamilyRegular,
              fontSize: 11,
              color: colors.textMuted,
              marginTop: 1,
            }}
          >
            {t('chat.subtitle', { defaultValue: 'Your cleaner' })}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      >
        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={r => r.key}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.xs,
            paddingBottom: spacing.md,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          renderItem={({ item }) => {
            if (item.type === 'date' || item.type === 'notif') {
              return <ChatNotif label={item.label} />;
            }
            const local = findLocalById(item.localId);
            const status =
              local?.status ?? (item.data as LocalMessage).status ?? 'sent';
            return (
              <MessageBubble
                message={{
                  id: String(item.data.id),
                  text: item.data.type === 'image' ? '' : item.data.message,
                  imageUri:
                    item.data.type === 'image' ? item.data.message : undefined,
                  senderId: String(item.data.sender_id ?? ''),
                  senderName: item.data.sender?.name,
                  createdAt: item.data.created_at,
                  status: status as any,
                }}
                isMine={item.isMine}
                showAvatar={item.showAvatar}
                isFirstInGroup={item.isFirstInGroup}
                onImagePress={uri => setViewerUri(uri)}
                onRetry={local ? () => retryLocal(local) : undefined}
              />
            );
          }}
        />

        <ChatInput onSend={sendText} onImage={pickImage} />
      </KeyboardAvoidingView>

      <ImageViewer uri={viewerUri} onClose={() => setViewerUri(null)} />
    </View>
  );
}