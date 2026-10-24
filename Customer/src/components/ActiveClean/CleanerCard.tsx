// src/components/ActiveClean/CleanerCard.tsx
import React, { useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Card, Avatar } from '../../ui';
import type { Cleaner } from '../../domain/models/clean';

// Enable LayoutAnimation on Android
if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  cleaner: Cleaner;
  onChat: () => void;
  onCall?: () => void;
  /** Start expanded? Default: collapsed */
  defaultExpanded?: boolean;
}

const CleanerCard: React.FC<Props> = ({
  cleaner,
  onChat,
  onCall,
  defaultExpanded = false,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [expanded, setExpanded] = useState(defaultExpanded);
  const chevronRotate = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;

  const toggle = () => {
    // LayoutAnimation gives a smooth height transition on both platforms
    LayoutAnimation.configureNext({
      duration: 220,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
      },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });

    Animated.timing(chevronRotate, {
      toValue: expanded ? 0 : 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    setExpanded((v) => !v);
  };

  const chevronStyle = {
    transform: [
      {
        rotate: chevronRotate.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '180deg'],
        }),
      },
    ],
  };

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {/* ── Collapsed header (always visible) ─────────────── */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={toggle}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: spacing.md,
          gap: spacing.md,
        }}
      >
        <Avatar
          name={`${cleaner.firstName} ${cleaner.lastName}`}
          uri={cleaner.avatar}
          size={44}
        />
        <View style={{ flex: 1 }}>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              fontSize: 10,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            {t('activeClean.your_cleaner')}
          </Text>
          <Text
            variant="title"
            numberOfLines={1}
            style={{ fontSize: 15, marginTop: 1 }}
          >
            {cleaner.firstName} {cleaner.lastName}
          </Text>
        </View>

        {/* Rating chip (compact) */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 10,
            backgroundColor: '#FFF7E0',
          }}
        >
          <Ionicons name="star" size={10} color="#FFB800" />
          <Text
            variant="caption"
            style={{ fontSize: 11, fontWeight: '700', color: '#B45309' }}
          >
            {cleaner.rating.toFixed(1)}
          </Text>
        </View>

        {/* Chevron */}
        <Animated.View style={chevronStyle}>
          <Feather name="chevron-down" size={18} color={colors.textMuted} />
        </Animated.View>
      </TouchableOpacity>

      {/* ── Expanded content ──────────────────────────────── */}
      {expanded && (
        <View
          style={{
            paddingHorizontal: spacing.md,
            paddingBottom: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
            paddingTop: spacing.sm,
          }}
        >
          {/* Stats row */}
          <View
            style={{
              flexDirection: 'row',
              gap: spacing.sm,
              marginBottom: spacing.md,
            }}
          >
            <StatChip
              icon="check-circle"
              label={`${cleaner.completedJobs} jobs`}
            />
            <StatChip icon="award" label="Verified" />
            <StatChip icon="shield" label="Insured" />
          </View>

          {/* Action buttons */}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TouchableOpacity
              onPress={onChat}
              activeOpacity={0.85}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                height: 42,
                borderRadius: radius.md ?? 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              }}
            >
              <Feather
                name="message-circle"
                size={15}
                color={colors.primary}
              />
              <Text
                variant="bodySmall"
                color="primary"
                style={{ fontWeight: '600', fontSize: 13 }}
              >
                Chat
              </Text>
            </TouchableOpacity>

            {onCall && (
              <TouchableOpacity
                onPress={onCall}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  height: 42,
                  borderRadius: radius.md ?? 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                }}
              >
                <Feather name="phone" size={15} color={colors.primary} />
                <Text
                  variant="bodySmall"
                  color="primary"
                  style={{ fontWeight: '600', fontSize: 13 }}
                >
                  Call
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </Card>
  );
};

// ── Small stat chip ─────────────────────────────────────────
const StatChip: React.FC<{ icon: any; label: string }> = ({ icon, label }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
      }}
    >
      <Feather name={icon} size={11} color={colors.primary} />
      <Text
        variant="caption"
        color="textMuted"
        style={{ fontSize: 11, fontWeight: '600' }}
      >
        {label}
      </Text>
    </View>
  );
};

export default CleanerCard;