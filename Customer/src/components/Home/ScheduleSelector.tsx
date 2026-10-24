// src/components/Home/ScheduleSelector.tsx
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Chip } from '../../ui';
import {  TimePicker, TimeValue } from '../../ui/pickers/TimePicker';
import { FREQUENCIES } from '../../domain/constants/schedule';
import DatePicker from '../../ui/pickers/DatePicker';

interface Props {
  date: Date | null;
  time: TimeValue;
  frequencyId?: number;
  onDate: (d: Date | null) => void;
  onTime: (t: TimeValue) => void;
  onFrequency: (id: number) => void;
}

const ScheduleSelector: React.FC<Props> = ({
  date,
  time,
  frequencyId,
  onDate,
  onTime,
  onFrequency,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <View style={{ gap: spacing.md }}>
      <DatePicker value={date} onChange={onDate} label={t('home.date')} placeholder={t('common.optional')} />
      <TimePicker value={time} onChange={onTime} label={t('home.time')} placeholder={t('common.optional')} />
      
    </View>
  );
};

export default ScheduleSelector;