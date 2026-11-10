// Cleaner/components/Inputs/BottomSelect.tsx
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheet, BottomSheetHandle } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  children: React.ReactNode;
  handleShowbottomSheet: (show: boolean) => void;
  snapPoints?: (number | string)[];
}

const BottomSelect: React.FC<Props> = ({
  children,
  handleShowbottomSheet,
  snapPoints,
}) => {
  const { theme } = useTheme();
  const ref = React.useRef<BottomSheetHandle>(null);

  // Auto-open on mount since this component is conditionally rendered by parent
  React.useEffect(() => {
    setTimeout(() => ref.current?.snapToIndex(0), 50);
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable
        onPress={() => handleShowbottomSheet(false)}
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.backdrop }]}
      />
      <BottomSheet
        ref={ref}
        snapPoints={snapPoints ?? [220]}
        onIndexChange={i => {
          if (i === 0) handleShowbottomSheet(false);
        }}
      >
        <View style={{ padding: 20 }}>{children}</View>
      </BottomSheet>
    </View>
  );
};

export default BottomSelect;