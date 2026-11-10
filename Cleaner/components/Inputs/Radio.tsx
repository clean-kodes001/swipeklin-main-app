// Cleaner/components/Inputs/Radio.tsx
import React from 'react';
import { TouchableOpacity, View } from 'react-native';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Item { id: number | string; name: string }
interface Props {
  title?: string;
  items: Item[];
  id: string;
  form: any;
}

const Radio: React.FC<Props> = ({ title, items, id, form }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View style={{ paddingHorizontal: spacing.lg, marginVertical: spacing.md }}>
      {title ? (
        <Text variant="label" align="center" style={{ marginBottom: 8 }}>
          {title}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: spacing.md,
        }}
      >
        {items.map((item, index) => {
          const active = form.values[id] === item.id;
          return (
            <TouchableOpacity
              key={index}
              onPress={() => form.setFieldValue(id, item.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 5,
                  borderColor: active ? colors.primary : colors.borderStrong,
                }}
              />
              <Text variant="bodySmall" weight="semibold" align="center">
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default Radio;