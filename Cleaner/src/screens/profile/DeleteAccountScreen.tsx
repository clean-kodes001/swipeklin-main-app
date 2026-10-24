// src/screens/profile/DeleteAccountScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Input, Button, Checkbox } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'DeleteAccount'>;

const CONFIRM_WORD = 'DELETE';

export default function DeleteAccountScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [confirmed, setConfirmed] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  const wordMatches = typed.trim().toUpperCase() === CONFIRM_WORD;
  const canDelete = confirmed && wordMatches && !deleting;

  const handleDelete = () => {
    Alert.alert(
      t('profile.delete.title', { defaultValue: 'Delete account?' }),
      t('profile.delete.confirm', {
        defaultValue: 'This action is permanent and cannot be undone.',
      }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('profile.delete.proceed', { defaultValue: 'Delete' }),
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            await new Promise((r) => setTimeout(r, 600));
            // TODO: replace with real dispatch
            dispatch({ type: 'user/logout' });
            setDeleting(false);
          },
        },
      ],
    );
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.delete.title', { defaultValue: 'Delete account' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: `${colors.danger}14`,
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: spacing.md,
          }}
        >
          <Feather name="alert-triangle" size={32} color={colors.danger} />
        </View>

        <Text variant="h3" align="center">
          {t('profile.delete.heading', { defaultValue: 'This cannot be undone' })}
        </Text>

        <Card>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {t('profile.delete.what', { defaultValue: 'What happens when you delete' })}
          </Text>
          {[
            t('profile.delete.list.profile', { defaultValue: 'Your profile and personal information will be permanently removed.' }),
            t('profile.delete.list.history', { defaultValue: 'Your completed jobs and payouts history will be deleted.' }),
            t('profile.delete.list.payment', { defaultValue: 'Your payout methods will be detached from your account.' }),
            t('profile.delete.list.permanent', { defaultValue: 'This action cannot be undone.' }),
          ].map((line, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 }}>
              <Feather name="x-circle" size={14} color={colors.danger} style={{ marginTop: 3, marginRight: spacing.sm }} />
              <Text variant="bodySmall" color="textSecondary" style={{ flex: 1, lineHeight: 20 }}>
                {line}
              </Text>
            </View>
          ))}
        </Card>

        <Card>
          <Checkbox
            checked={confirmed}
            onChange={setConfirmed}
            label={t('profile.delete.acknowledge', {
              defaultValue: 'I understand this action is permanent and cannot be undone.',
            })}
          />

          <Input
            label={t('profile.delete.typeToConfirm', {
              defaultValue: 'Type {{word}} to confirm',
              word: CONFIRM_WORD,
            })}
            value={typed}
            onChangeText={(v) => setTyped(v.slice(0, CONFIRM_WORD.length))}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder={CONFIRM_WORD}
            containerStyle={{ marginTop: spacing.md }}
            error={typed.length > 0 && !wordMatches ? t('profile.delete.noMatch', { defaultValue: 'Word does not match' }) : undefined}
          />

          {typed.length > 0 && wordMatches && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: 4 }}>
              <Feather name="check-circle" size={12} color={colors.success} />
              <Text variant="caption" style={{ color: colors.success, fontSize: 11, fontWeight: '600' }}>
                {t('profile.delete.match', { defaultValue: 'Word matches' })}
              </Text>
            </View>
          )}
        </Card>

        <Button
          label={deleting
            ? t('common.please_wait', { defaultValue: 'Deleting…' })
            : t('profile.delete.proceed', { defaultValue: 'Delete account' })}
          variant="danger"
          onPress={handleDelete}
          disabled={!canDelete}
          loading={deleting}
          size="lg"
        />
      </ScrollView>
    </Screen>
  );
}