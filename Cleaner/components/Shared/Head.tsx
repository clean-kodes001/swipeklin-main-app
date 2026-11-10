// Cleaner/components/Shared/Head.tsx
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import Text from './Text';
import { useTheme } from '@theme';

interface HeadProps {
  navigation: { goBack: () => void };
  secondButtonTitle?: string;
  handleSecondButton?: () => void;
  disableSecondButton?: boolean;
  pageTitle?: string;
  type?: number;
}

const Head: React.FC<HeadProps> = ({
  navigation,
  secondButtonTitle,
  handleSecondButton,
  disableSecondButton,
  pageTitle,
  type,
}) => {
  const { theme } = useTheme();
  const { colors } = theme;

  return (
    <View
      style={{
        width: '100%',
        marginRight: 12,
        marginTop: 8,
        marginBottom: 4,
        alignItems: 'center',
        justifyContent: 'space-between',
        flexDirection: 'row',
      }}
    >
      <TouchableOpacity
        onPress={() => navigation?.goBack()}
        style={{ width: 30, height: 30 }}
      >
        {type === 2 ? (
          <MaterialCommunityIcons
            name="keyboard-backspace"
            color={colors.primary}
            size={28}
          />
        ) : (
          <MaterialCommunityIcons
            name="chevron-left"
            color={colors.primary}
            size={36}
          />
        )}
      </TouchableOpacity>

      {type === 2 && (
        <View style={{ padding: 10 }}>
          <Text
            fontType="roboto"
            medium
            color={colors.primary}
            style={{ fontSize: 18 }}
          >
            {pageTitle}
          </Text>
        </View>
      )}

      <TouchableOpacity
        disabled={disableSecondButton}
        onPress={handleSecondButton}
        style={{
          padding: type === 2 ? 10 : 15,
          opacity: disableSecondButton ? 0.5 : 1,
        }}
      >
        <Text
          fontType="roboto"
          medium
          color={colors.primary}
          style={{ fontSize: 16 }}
        >
          {secondButtonTitle}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default Head;