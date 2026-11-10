// Cleaner/ui/Screen.tsx
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
  Edge,
} from 'react-native-safe-area-context';
import { useTheme } from '@theme';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  keyboardAvoiding?: boolean;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  background?: 'background' | 'surface' | 'surfaceMuted';
}

export const Screen: React.FC<Props> = ({
  children,
  scroll = false,
  padded = false,
  keyboardAvoiding = false,
  edges = ['top', 'bottom', 'left', 'right'],
  style,
  contentContainerStyle,
  background = 'background',
}) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const paddingStyle: ViewStyle = padded
    ? { paddingHorizontal: theme.spacing.lg }
    : {};

  const bg = theme.colors[background];

  const inner = scroll ? (
    <ScrollView
      style={{ flex: 1, backgroundColor: bg }}
      contentContainerStyle={[
        { flexGrow: 1, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.lg },
        paddingStyle,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        { flex: 1, backgroundColor: bg },
        paddingStyle,
        style,
      ]}
    >
      {children}
    </View>
  );

  const wrapped = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
    >
      {inner}
    </KeyboardAvoidingView>
  ) : (
    inner
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[{ flex: 1, backgroundColor: bg }, style]}
    >
      {wrapped}
    </SafeAreaView>
  );
};

export default Screen;