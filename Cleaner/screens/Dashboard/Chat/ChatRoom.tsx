// Cleaner/screens/Dashboard/Chat/ChatRoom.jsx
import React, {useState, useEffect, useMemo, useCallback, useRef} from 'react';
import {
  StyleSheet,
  View,
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  FlatList,
  Platform,
  InteractionManager,
  Keyboard,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {
  useSafeAreaInsets,
  SafeAreaView,
} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Pusher from 'pusher-js/react-native';
import Echo from 'laravel-echo';
import {useTranslation} from 'react-i18next';

import Text from '../../../components/Shared/Text';
import pusherConfig from '../../../pusher.json';
import MyChat from '../../../components/chat/MyChat';
import ChatBtm from '../../../components/chat/ChatBtm';
import OthersChat from '../../../components/chat/OthersChat';
import ChatScreenHead from '../../../components/chat/ChatScreenHead';
import Head from '../../../components/Shared/Head';
import timeformatter from '../../../utils/timeformatter';
import {getChat} from '../../../store/actions/chats/getChats';
import {clearRoom} from '../../../store/reducer/chatSlice';
import {getClean} from '../../../store/actions/dashboard/getClean';
import {
  setMessageCount,
  logOut,
  incrementMessageCount,
} from '../../../store/reducer/userSlice';

const TAG = '[CHATROOM]';
const log = (...a) => console.log(TAG, ...a);
const warn = (...a) => console.warn(TAG, ...a);

// Hermes / Metro interop fix for pusher-js.
const PusherConstructor = Pusher?.Pusher ?? Pusher?.default ?? Pusher;

// Normalise whatever getChat returns into an array of message objects.
const toMessageArray = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.messages)) return payload.messages;
  if (Array.isArray(payload.chats)) return payload.chats;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
};

const ChatRoom = ({navigation}) => {
  const {t} = useTranslation();

  if (
    Platform.OS === 'android' &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  useSafeAreaInsets();

  // ── Store selectors ───────────────────────────────────────────────────
  const cleanData = useSelector((state) => state.user.clean);
  const cleanRequest = useSelector((state) => state.user.cleanRequest);
  const acceptedCleanRequest = useSelector(
    (state) => state.user.acceptedCleanRequest,
  );
  const chatsFromStore = useSelector((state) => state.chat?.chats);
  const user = useSelector((state) => state.user?.user);

  const currentClean =
    acceptedCleanRequest?.clean ?? cleanData ?? cleanRequest ?? null;
  const cleanID = currentClean?.id ?? null;

  // ── Local UI state ───────────────────────────────────────────────────
  const [_chats, _setChats] = useState([]);
  const [typingUser, setTypingUser] = useState('');
  const typingTimerRef = useRef(null);
  const flatListRef = useRef();

  // ── Diagnostic: log once on mount ────────────────────────────────────
  useEffect(() => {
    log('mount', {
      cleanID,
      hasUser: !!user?.id,
      userId: user?.id,
      acceptedCleanStatus: acceptedCleanRequest?.status ?? null,
      cleanRequestId: cleanRequest?.id ?? null,
      cleanDataId: cleanData?.id ?? null,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Kick back to Home if there's no clean id ─────────────────────────
  useEffect(() => {
    if (cleanID) return;
    log('no cleanID → navigating Home');
    const handle = InteractionManager.runAfterInteractions(() => {
      navigation.navigate('Home');
    });
    return () => handle.cancel();
  }, [cleanID, navigation]);

  // ── Fetch chats. Re-run when cleanID changes (or becomes available) ──
  useEffect(() => {
    log('getChat effect', {cleanID});
    dispatch(getChat(cleanID ?? undefined));
    if (!cleanID) {
      // Try to hydrate the clean so cleanID becomes known
      dispatch(getClean());
    }
  }, [dispatch, cleanID]);

  // ── Initial cleanup when screen unmounts ─────────────────────────────
  useEffect(() => {
    return () => dispatch(clearRoom());
  }, [dispatch]);

  // ── Clear unread badge on focus (single effect) ──────────────────────
  useFocusEffect(
    useCallback(() => {
      log('focused → setMessageCount(0)');
      dispatch(setMessageCount(0));
    }, [dispatch]),
  );

  // ── Sync fetched chats into local state ──────────────────────────────
  useEffect(() => {
    const arr = toMessageArray(chatsFromStore);
    log('sync chatsFromStore', {
      rawType: Array.isArray(chatsFromStore) ? 'array' : typeof chatsFromStore,
      rawKeys:
        chatsFromStore && !Array.isArray(chatsFromStore)
          ? Object.keys(chatsFromStore)
          : null,
      count: arr.length,
    });

    const adapted = arr.map((chat) => {
      const isMine = Number(user?.id) === Number(chat.sender_id);
      const kind = isMine
        ? 'mine'
        : !chat.sender
        ? 'notification'
        : 'others';
      return {
        message: chat.message,
        messageType: chat.type || 'text',
        type: kind,
        time: chat.created_at,
        first_name: chat?.sender?.name,
        status: 'sent',
        avatar: chat?.receiver?.avatar,
      };
    });

    if (adapted.length > 0) {
      log('first message sample', adapted[0]);
    }
    _setChats(adapted);
  }, [chatsFromStore, user?.id]);

  // ── Keyboard scroll-to-bottom ────────────────────────────────────────
  useEffect(() => {
    const event =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(event, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTimeout(() => flatListRef.current?.scrollToEnd({animated: true}), 300);
    });
    return () => sub.remove();
  }, []);

  // ── Message helpers ──────────────────────────────────────────────────
  const pushMyChat = useCallback((message, time, messageType = 'text') => {
    _setChats((prev) => [
      ...prev,
      {type: 'mine', messageType, message, time},
    ]);
    setTimeout(() => flatListRef.current?.scrollToEnd({animated: true}), 100);
  }, []);

  const incomingMessage = useCallback(
    (message, sender) => {
      if (Number(user?.id) === Number(sender?.id)) {
        log('incomingMessage from self — skip (already rendered via pushMyChat)');
        return;
      }
      log('incomingMessage from other', {
        senderId: sender?.id,
        type: message?.type,
        text: message?.message,
      });
      _setChats((prev) => [
        ...prev,
        {
          user,
          type: 'others',
          messageType: message?.type ?? 'text',
          message: message?.message,
          time: new Date(),
          first_name: sender?.name,
        },
      ]);
      if (!isFocused) dispatch(incrementMessageCount());
    },
    [dispatch, isFocused, user],
  );

  // ── Auth token for Pusher ────────────────────────────────────────────
  const [token, setToken] = useState(null);
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        try {
          const tkn = await AsyncStorage.getItem('accessToken');
          if (mounted) setToken(tkn);
          if (!tkn) dispatch(logOut());
        } catch {}
      })();
      return () => {
        mounted = false;
      };
    }, [dispatch]),
  );

  // ── Pusher client ────────────────────────────────────────────────────
  const PusherClient = useMemo(() => {
    if (!token || !PusherConstructor) return null;
    try {
      return new PusherConstructor(pusherConfig.key, {
        ...pusherConfig,
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
        userAuthentication: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      });
    } catch (err) {
      warn('Pusher init failed', err);
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (!PusherClient) return;
    const connection = PusherClient.connection;
    const onStateChange = (states) => {
      log('Pusher state:', states?.previous, '→', states?.current);
    };
    const onConnected = () =>
      log('Pusher connected', connection?.socket_id);
    const onError = (err) => warn('Pusher error', err);

    connection.bind('state_change', onStateChange);
    connection.bind('connected', onConnected);
    connection.bind('error', onError);
    return () => {
      connection.unbind('state_change', onStateChange);
      connection.unbind('connected', onConnected);
      connection.unbind('error', onError);
    };
  }, [PusherClient]);

  const echo = useMemo(
    () =>
      PusherClient
        ? new Echo({broadcaster: 'pusher', client: PusherClient})
        : null,
    [PusherClient],
  );

  // ── Chat channel subscription ────────────────────────────────────────
  useEffect(() => {
    if (!cleanID || !echo) {
      log('chat channel: SKIP — missing cleanID or echo', {
        cleanID,
        hasEcho: !!echo,
      });
      return;
    }
    const channelName = `chat.${cleanID}`;
    log('chat channel: joining', channelName);

    let channel;
    try {
      channel = echo
        .join(channelName)
        .here((users) => log('chat presence: here', users?.length, users))
        .joining((u) => log('chat presence: joining', u))
        .leaving((u) => log('chat presence: leaving', u))
        .listen('.chat.message', ({message, user: sender}) => {
          log('chat message RECEIVED', {senderId: sender?.id, message});
          incomingMessage(message, sender);
        })
        .listenForWhisper('typing', (e) => {
          setTypingUser(e.name);
          if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
          typingTimerRef.current = setTimeout(() => setTypingUser(''), 10000);
        });
      channel.error?.((e) => warn('chat channel error', e));
    } catch (e) {
      warn('chat channel subscribe threw', e);
    }

    return () => {
      log('chat channel: leaving', channelName);
      try {
        echo.leave(channelName);
      } catch {}
    };
  }, [cleanID, echo, incomingMessage]);

  // ── Typing whisper ────────────────────────────────────────────────────
  const startTyping = useCallback(() => {
    if (!cleanID || !echo) return;
    try {
      echo.join(`chat.${cleanID}`).whisper('typing', {name: user?.name});
    } catch {}
  }, [echo, user, cleanID]);

  // ── Image viewer ──────────────────────────────────────────────────────
  const handleDisplayImages = useCallback(
    (images) => {
      const _images = (images || []).map((uri) => ({uri}));
      navigation.navigate('viewimages', {images: _images, startIndex: 0});
    },
    [navigation],
  );

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['right', 'top', 'left']}>
      <RNKeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}>
        <View style={{marginHorizontal: 18}}>
          <Head pageTitle={t('chat.title')} type={2} navigation={navigation} />
        </View>

        <ChatScreenHead
          navigation={navigation}
          sender={chatsFromStore?.sender}
        />

        {typingUser ? (
          <Text style={styles.typingUser}>{typingUser} is typing ...</Text>
        ) : null}

        <FlatList
          ref={flatListRef}
          removeClippedSubviews={false}
          style={{flex: 1}}
          contentContainerStyle={[styles.chatContent, {paddingBottom: 20}]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({animated: true})
          }
          onLayout={() => flatListRef.current?.scrollToEnd({animated: false})}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          data={_chats}
          keyExtractor={(item, index) => `${item.time}-${index}`}
          ListEmptyComponent={
            <View style={{paddingTop: 40, alignItems: 'center'}}>
              <Text style={{fontSize: 13, color: '#8A94A2'}}>
                {t('chat.empty', {defaultValue: 'No messages yet'})}
              </Text>
            </View>
          }
          renderItem={({item, index}) => {
            const isLastItem =
              _chats.length > 0 && _chats.length - 1 === index;
            const {message, type, time, first_name, messageType} = item;

            if (type === 'mine') {
              return (
                <MyChat
                  message={message}
                  messageType={messageType}
                  onImagePress={() => handleDisplayImages([message])}
                  time={timeformatter(time)}
                  isLastItem={isLastItem}
                />
              );
            }
            if (type === 'others') {
              return (
                <OthersChat
                  avatar={user?.avatar}
                  first_name={first_name}
                  message={message}
                  messageType={messageType}
                  onImagePress={() => handleDisplayImages([message])}
                  time={timeformatter(time)}
                />
              );
            }
            if (type === 'notification') {
              return (
                <View style={styles.notification}>
                  <Text style={{fontSize: 12, color: '#112950'}}>
                    {message}
                  </Text>
                  <Text style={{fontSize: 10, color: '#112950'}}>
                    {timeformatter(time)}
                  </Text>
                </View>
              );
            }
            return null;
          }}
        />

        <ChatBtm pushMyChat={pushMyChat} startTyping={startTyping} />
      </RNKeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ChatRoom;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff'},
  chatContent: {position: 'relative', marginHorizontal: 18},
  notification: {
    backgroundColor: '#F2F4F5',
    paddingHorizontal: 16,
    paddingVertical: 4,
    alignSelf: 'center',
    marginVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingUser: {color: 'green', textAlign: 'center'},
});