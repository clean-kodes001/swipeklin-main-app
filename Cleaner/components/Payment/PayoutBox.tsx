// Cleaner/components/Payment/PayoutBox.tsx
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface PayoutAccount {
  id: string;
  account_holder_name?: string;
  bank_name?: string;
  last4?: string;
  is_default?: boolean;
}

interface Props {
  card: PayoutAccount;
  isDefault?: boolean;
  showDelete?: boolean;
  loadingAction?: boolean;
  onSetDefault?: () => void;
  onDelete?: () => void;
}

const PayoutBox: React.FC<Props> = ({
  card,
  isDefault,
  showDelete,
  loadingAction,
  onSetDefault,
  onDelete,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const [show, setShow] = useState(false);

  const hasMenuItems =
    (!isDefault && !!onSetDefault) || (showDelete && !!onDelete);

  const handleDotsPress = () => {
    if (!hasMenuItems) return;
    setShow((prev) => !prev);
  };

  return (
    <View style={{ width: '95%', position: 'relative' }}>
      <View
        style={{
          height: 100,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: colors.primarySoft,
        }}
      >
        <ImageBackground
          style={{ paddingTop: 12, paddingBottom: 4, width: '100%', height: 100 }}
          source={require('../../../assets/media/images/bank-bg.png')}
        >
          <View
            style={{
              flex: 1,
              marginHorizontal: 20,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                variant="body"
                weight="medium"
                numberOfLines={1}
                style={{ marginBottom: 8 }}
              >
                {card?.account_holder_name || card?.bank_name || 'Bank account'}
              </Text>
              {card?.bank_name && card?.account_holder_name ? (
                <Text
                  variant="caption"
                  color="textSecondary"
                  numberOfLines={1}
                  style={{ marginBottom: 6 }}
                >
                  {card.bank_name}
                </Text>
              ) : null}
              {isDefault ? (
                <View
                  style={{
                    backgroundColor: colors.warningSoft,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 4,
                    alignSelf: 'flex-start',
                  }}
                >
                  <Text variant="caption" weight="semibold" color="warning">
                    {t('accounts.default_badge')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text variant="body" weight="semibold" color="textPrimary">
              ****{card?.last4 || '----'}
            </Text>
          </View>
          <View style={{ width: '100%', paddingRight: 20, alignItems: 'flex-end' }}>
            <TouchableOpacity onPress={handleDotsPress} hitSlop={10}>
              <MaterialCommunityIcons
                size={36}
                color={hasMenuItems ? colors.textPrimary : colors.border}
                name="dots-horizontal"
              />
            </TouchableOpacity>
          </View>
        </ImageBackground>
      </View>

      {show && (
        <>
          <TouchableOpacity
            onPress={() => setShow(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 10,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: 56,
              right: 16,
              zIndex: 20,
              borderRadius: 12,
              paddingVertical: 8,
              paddingHorizontal: 16,
              backgroundColor: colors.surface,
              minWidth: 160,
              borderWidth: 1,
              borderColor: colors.border,
              ...theme.shadows.sm,
            }}
          >
            {loadingAction ? (
              <ActivityIndicator color={colors.primary} style={{ paddingVertical: 8 }} />
            ) : (
              <>
                {!isDefault && onSetDefault ? (
                  <TouchableOpacity
                    onPress={() => {
                      setShow(false);
                      onSetDefault();
                    }}
                    style={{ paddingVertical: 10 }}
                  >
                    <Text variant="bodySmall" weight="medium">
                      {t('accounts.set_as_default')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                {showDelete && onDelete ? (
                  <TouchableOpacity
                    onPress={() => {
                      setShow(false);
                      onDelete();
                    }}
                    style={{ paddingVertical: 10 }}
                  >
                    <Text variant="bodySmall" weight="medium" color="danger">
                      {t('accounts.delete')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
};

export default PayoutBox;