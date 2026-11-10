// Cleaner/components/Dashboard/PropertyImageStrip.jsx
import React, { useState } from 'react';
import { ActivityIndicator, Image, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';

const COLLAPSED_COUNT = 8;

const PropertyImageStrip = ({
  serverImages = [],
  uploads,
  onPressServerImage,
  onRetry,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const [expanded, setExpanded] = useState(false);
  const pending = Object.values(uploads || {});

  if (!serverImages.length && !pending.length) return null;

  const reasonFor = entry =>
    entry.reasonText || (entry.reasonKey ? t(entry.reasonKey) : null);

  const captionFor = entry => {
    if (entry.status === 'uploading') return t('cleanDetails.photo_uploading');
    return entry.status === 'failed'
      ? t('cleanDetails.photo_retry')
      : t('cleanDetails.photo_retake');
  };

  const unfinishedCount = pending.filter(e => e.status !== 'uploading').length;

  const collapsible = serverImages.length > COLLAPSED_COUNT;
  const visibleServerImages =
    collapsible && !expanded ? serverImages.slice(0, COLLAPSED_COUNT) : serverImages;

  return (
    <View style={{ marginTop: 4, gap: 8 }}>
      <Text variant="caption" color="textSecondary">
        {t('cleanDetails.photos_uploaded_count', { count: serverImages.length })}
        {unfinishedCount > 0
          ? ` · ${t('cleanDetails.photos_not_uploaded_count', {
              count: unfinishedCount,
            })}`
          : ''}
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
        {visibleServerImages.map((uri, index) => (
          <TouchableOpacity
            key={uri}
            onPress={() => onPressServerImage(index)}
            style={{ width: 72 }}
          >
            <Image
              source={{ uri }}
              style={{
                width: 72,
                height: 72,
                borderRadius: 8,
                backgroundColor: colors.border,
              }}
            />
          </TouchableOpacity>
        ))}

        {pending.map(entry => (
          <View key={entry.localId} style={{ width: 72 }}>
            <TouchableOpacity
              disabled={entry.status !== 'failed'}
              onPress={() => onRetry(entry)}
            >
              <Image
                source={{ uri: entry.uri }}
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 8,
                  backgroundColor: colors.border,
                  opacity: 0.35,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                {entry.status === 'uploading' ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <MaterialCommunityIcons
                    name={entry.status === 'failed' ? 'reload' : 'camera-off-outline'}
                    size={22}
                    color={entry.status === 'failed' ? colors.warning : colors.textSecondary}
                  />
                )}
              </View>
            </TouchableOpacity>
            <Text
              variant="caption"
              color={entry.status === 'failed' ? 'warning' : 'textSecondary'}
              style={{ marginTop: 4 }}
            >
              {captionFor(entry)}
            </Text>
            {entry.status !== 'uploading' && reasonFor(entry) ? (
              <Text variant="caption" color="textSecondary" style={{ marginTop: 2, fontSize: 10 }}>
                {reasonFor(entry)}
              </Text>
            ) : null}
          </View>
        ))}
      </View>

      {collapsible ? (
        <TouchableOpacity
          onPress={() => setExpanded(v => !v)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text variant="bodySmall" weight="semibold" color="primary">
            {expanded
              ? t('cleanDetails.photos_show_less')
              : t('cleanDetails.photos_show_all', { count: serverImages.length })}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default PropertyImageStrip;