// Cleaner/components/Inputs/NumberSelect.tsx
import React, { useState } from 'react';
import { Pressable, StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import { AntDesign } from '@expo/vector-icons';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Item { id: string; name: string }
interface Props {
  item: Item;
  form: any;
  least?: number;
  value?: number;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  width?: number | string;
  moreInfo?: boolean;
  onClickMoreInfo?: () => void;
  setFieldValue?: (id: string, v: number) => void;
}

const NumberSelect: React.FC<Props> = ({
  item: { id, name },
  form,
  least = 0,
  style,
  containerStyle,
  width,
  moreInfo,
  onClickMoreInfo,
}) => {
  const { theme } = useTheme();
  const { colors, radius } = theme;
  const [number, setNumber] = useState<number>(form.values[id] ?? 0);
  const formsMin = form.values[`${id}_min`];

  const decrementDisabled = formsMin && formsMin > 0 ? number <= formsMin : number <= least;

  return (
    <View
      style={[
        { alignItems: 'center', width: width ?? '47%' },
        containerStyle,
      ]}
    >
      <Pressable
        onPress={onClickMoreInfo}
        style={{ alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 6 }}
      >
        <Text variant="label" color="textSecondary">{name}</Text>
        {moreInfo ? (
          <AntDesign name="questioncircleo" color={colors.textMuted} size={14} />
        ) : null}
      </Pressable>

      <View
        style={[
          {
            width: '100%',
            height: 45,
            paddingVertical: 6,
            paddingHorizontal: 8,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: radius.md,
            gap: 12,
            justifyContent: 'space-between',
            borderWidth: 1,
            borderColor: colors.border,
          },
          style,
        ]}
      >
        <TouchableOpacity
          disabled={decrementDisabled}
          onPress={() => {
            form.setFieldValue(id, number - 1);
            setNumber(prev => prev - 1);
          }}
          style={{
            height: '100%',
            width: 30,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: decrementDisabled ? 0.4 : 1,
          }}
        >
          <AntDesign name="minus" size={14} color={colors.primary} />
        </TouchableOpacity>

        <View
          style={{
            backgroundColor: colors.surfaceMuted,
            height: '100%',
            width: 34,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.sm,
          }}
        >
          <Text variant="body" weight="bold">{number}</Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            form.setFieldValue(id, number + 1);
            setNumber(prev => prev + 1);
          }}
          style={{
            height: '100%',
            width: 30,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AntDesign size={16} name="plus" color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default NumberSelect;