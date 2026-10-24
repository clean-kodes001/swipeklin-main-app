// src/components/Home/AddressPicker.tsx
import React from 'react';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Input } from '../../ui';

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const AddressPicker: React.FC<Props> = ({ value, onChange }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();

  return (
    <Input
      label={t('home.address_label')}
      placeholder={t('home.address_placeholder')}
      leftIcon="map-pin"
      value={value}
      onChangeText={onChange}
    />
  );
};

export default AddressPicker;