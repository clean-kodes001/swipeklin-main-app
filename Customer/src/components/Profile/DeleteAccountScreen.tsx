// src/components/Profile/DeleteAccountScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Input, Screen, AppBar, Card, Checkbox } from '../../ui';
import { storage, KEYS } from '../../lib/storage';
import { logout } from '../../state/slices/userSlice';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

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

  const dangerColor = colors.danger ?? '#EF4444';
  const wordMatches = typed.trim().toUpperCase() === CONFIRM_WORD;
  const canDelete = confirmed && wordMatches && !deleting;

  const handleDelete = () => {
    Alert.alert(
      t('profile.delete.title'),
      t('profile.delete.confirm'),
      [
        { text: t('common.no'), style: 'cancel' },
        {
          text: t('profile.delete.proceed'),
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              // TODO: POST /account/delete
              await new Promise((r) => setTimeout(r, 700)); // mock
              await storage.clear();
              dispatch(logout());
              // No need to goBack — logout resets the nav tree
            } catch {
              setDeleting(false);
              Alert.alert(
                'Deletion failed',
                'Could not delete your account. Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.delete.title')}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Warning icon ───────────────────────────────── */}
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: `${dangerColor}14`,
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: spacing.md,
            marginBottom: spacing.sm,
          }}
        >
          <Feather name="alert-triangle" size={32} color={dangerColor} />
        </View>

        <Text variant="h3" align="center">
          {t('profile.delete.title')}
        </Text>
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ marginTop: 4, marginBottom: spacing.md }}
        >
          {t('profile.delete.confirm')}
        </Text>

        {/* ── What will be deleted ───────────────────────── */}
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontSize: 11,
            }}
          >
            What happens when you delete
          </Text>

          {[
            'Your profile and personal information will be permanently removed.',
            'Your booking history and saved addresses will be deleted.',
            'Your payment methods will be detached from your account.',
            'This action cannot be undone.',
          ].map((line, i) => (
            <View
              key={i}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                paddingVertical: 6,
              }}
            >
              <Feather
                name="x-circle"
                size={14}
                color={dangerColor}
                style={{ marginTop: 3, marginRight: spacing.sm }}
              />
              <Text
                variant="bodySmall"
                color="textSecondary"
                style={{ flex: 1, lineHeight: 20 }}
              >
                {line}
              </Text>
            </View>
          ))}
        </Card>

        {/* ── Confirmation steps ─────────────────────────── */}
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.md,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontSize: 11,
            }}
          >
            Confirm deletion
          </Text>

          <Checkbox
            checked={confirmed}
            onChange={setConfirmed}
            label={t('profile.delete.acknowledge')}
          />

          <View style={{ marginTop: spacing.md }}>
            <Input
              label={t('profile.delete.type_to_confirm', { word: CONFIRM_WORD })}
              placeholder={CONFIRM_WORD}
              value={typed}
              onChangeText={(v) => setTyped(v.slice(0, CONFIRM_WORD.length))}
              autoCapitalize="characters"
              autoCorrect={false}
            />

            {/* Live match indicator */}
            {typed.length > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 6,
                  paddingHorizontal: 4,
                }}
              >
                <Feather
                  name={wordMatches ? 'check-circle' : 'circle'}
                  size={12}
                  color={wordMatches ? '#10B981' : colors.textMuted}
                />
                <Text
                  variant="caption"
                  style={{
                    marginLeft: 4,
                    color: wordMatches ? '#10B981' : colors.textMuted,
                    fontSize: 11,
                    fontWeight: wordMatches ? '600' : '400',
                  }}
                >
                  {wordMatches ? 'Word matches' : `${typed.trim().length}/${CONFIRM_WORD.length}`}
                </Text>
              </View>
            )}
          </View>
        </Card>

        {/* ── Actions ────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button
            label={deleting ? 'Deleting account…' : t('profile.delete.proceed')}
            variant="danger"
            size="lg"
            onPress={handleDelete}
            disabled={!canDelete}
            loading={deleting}
          />
          <Button
            label={t('common.cancel')}
            variant="ghost"
            onPress={() => navigation.goBack()}
            disabled={deleting}
            size="lg"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}