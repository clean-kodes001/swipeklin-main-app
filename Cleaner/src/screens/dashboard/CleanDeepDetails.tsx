// src/screens/dashboard/CleanDeepDetails.tsx
import React from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { Text, Card, Divider } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';

import PropertyImageStrip from './PropertyImageStrip';

const DetailCell: React.FC<{ label: string; value: number | string | undefined | null }> = ({
  label,
  value,
}) => {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, minWidth: '45%', marginBottom: 12 }}>
      <Text variant="caption" color="textMuted" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="bodySmall" style={{ fontWeight: '600', marginTop: 2 }}>
        {value ?? '—'}
      </Text>
    </View>
  );
};

export default function CleanDeepDetails() {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const clean = acceptedClean?.clean;

  if (!clean) return null;

  return (
    <View style={{ gap: spacing.md }}>
      {/* Rooms */}
      <Card>
        <Text
          variant="caption"
          color="textMuted"
          style={{ marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 }}
        >
          {t('cleanDetails.bedrooms', { defaultValue: 'Rooms' })}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <DetailCell label={t('cleanDetails.bedrooms', { defaultValue: 'Bedrooms' })} value={clean.bedrooms} />
          <DetailCell label={t('cleanDetails.washrooms', { defaultValue: 'Washrooms' })} value={clean.washrooms} />
          <DetailCell label={t('cleanDetails.kitchens', { defaultValue: 'Kitchens' })} value={clean.kitchens} />
          <DetailCell label={t('cleanDetails.living_family_rooms', { defaultValue: 'Living rooms' })} value={clean.livingrooms} />
          <DetailCell label={t('cleanDetails.dinning_rooms', { defaultValue: 'Dining rooms' })} value={clean.dinningrooms} />
          <DetailCell label={t('cleanDetails.other_rooms', { defaultValue: 'Other rooms' })} value={clean.otherrooms} />
        </View>
      </Card>

      {/* Extras */}
      {clean.extras && (
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 }}
          >
            {t('cleanDetails.extras_header', { defaultValue: 'Extras' })}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <DetailCell label={t('cleanDetails.refrigerator', { defaultValue: 'Fridge' })} value={clean.extras.refridgerator} />
            <DetailCell label={t('cleanDetails.stove', { defaultValue: 'Stove' })} value={clean.extras.stove} />
            <DetailCell label={t('cleanDetails.dish_washer', { defaultValue: 'Dishwasher' })} value={clean.extras.dish_washer} />
            <DetailCell label={t('cleanDetails.microwave', { defaultValue: 'Microwave' })} value={clean.extras.microwave} />
          </View>
        </Card>
      )}

      {/* Notes */}
      {clean.notes ? (
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{ marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}
          >
            {t('cleanerDashboard.note', { defaultValue: 'Note' })}
          </Text>
          <Text variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
            {clean.notes}
          </Text>
        </Card>
      ) : null}

      {/* Photos */}
      <PropertyImageStrip />
    </View>
  );
}