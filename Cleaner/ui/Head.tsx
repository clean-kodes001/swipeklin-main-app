// Cleaner/ui/Head.tsx
import React from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props {
  /** Optional — falls back to navigation.goBack() */
  navigation?: any;
  pageTitle?: string;
  secondButtonTitle?: string;
  handleSecondButton?: () => void;
  disableSecondButton?: boolean;
  /** `2` shows a centered title (used by Profile/Settings screens) */
  type?: number;
  onBack?: () => void;
}

export const Head: React.FC<Props> = ({
  navigation,
  pageTitle,
  secondButtonTitle,
  handleSecondButton,
  disableSecondButton,
  type = 1,
  onBack,
}) => {
  const { theme } = useTheme();
  const nav = useNavigation<any>();
  const goBack = onBack ?? (() => (navigation ?? nav).goBack?.());

  return (
    <View
      style={{
        width: '100%',
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: theme.spacing.sm,
      }}
    >
      <Pressable
        onPress={goBack}
        hitSlop={10}
        style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="chevron-left" size={26} color={theme.colors.textPrimary} />
      </Pressable>

      {type === 2 && pageTitle ? (
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="h3" color="textPrimary" numberOfLines={1}>
            {pageTitle}
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}

      {secondButtonTitle ? (
        <Pressable
          onPress={disableSecondButton ? undefined : handleSecondButton}
          hitSlop={10}
          style={{ opacity: disableSecondButton ? 0.4 : 1, paddingHorizontal: 8 }}
        >
          <Text variant="body" color="primary" weight="semibold">
            {secondButtonTitle}
          </Text>
        </Pressable>
      ) : (
        <View style={{ width: 40 }} />
      )}
    </View>
  );
};

export default Head;