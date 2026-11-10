// Cleaner/components/History/DetailsItem.jsx
import React from 'react';
import { View } from 'react-native';
import { Text } from '../../ui';

const DetailsItem = ({ title, value }) => (
  <View style={{ gap: 4, flex: 1 }}>
    <Text variant="caption" color="textSecondary">{title}</Text>
    <Text variant="body" weight="semibold">{value}</Text>
  </View>
);

export default DetailsItem;