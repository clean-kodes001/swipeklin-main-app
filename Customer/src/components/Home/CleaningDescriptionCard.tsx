// src/components/Home/CleaningDescriptionCard.tsx
import React from 'react';
import { View, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { Text } from '../../ui';

interface Section {
  title: string;
  body: string;
}

interface Props {
  sections: Section[];
  serviceName: string;
}

const CleaningDescriptionCard: React.FC<Props> = ({ sections, serviceName }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  if (!sections || sections.length === 0) {
    return (
      <View
        style={{
          padding: spacing.md,
          borderRadius: 12,
          backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
        }}
      >
        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ fontSize: 12 }}
        >
          No details available for this service.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ maxHeight: 340 }}
      contentContainerStyle={{ paddingBottom: 4 }}
      showsVerticalScrollIndicator
      nestedScrollEnabled
    >
      <View style={{ gap: spacing.sm }}>
        {sections.map((section, i) => (
          <View
            key={i}
            style={{
              padding: spacing.md,
              borderRadius: 12,
              backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
            }}
          >
            {/* Section title with check icon */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginBottom: 4,
              }}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="check" size={10} color="#FFFFFF" />
              </View>
              <Text
                variant="bodySmall"
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  flex: 1,
                }}
              >
                {section.title}
              </Text>
            </View>

            {/* Body text */}
            <Text
              variant="caption"
              color="textSecondary"
              style={{
                fontSize: 12,
                lineHeight: 18,
                marginLeft: 24,
              }}
            >
              {section.body}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default CleaningDescriptionCard;