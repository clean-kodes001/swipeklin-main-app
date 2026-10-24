// src/components/Profile/ChangePasswordScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Input } from '../../ui';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ChangePassword'>;

export default function ChangePasswordScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // ── Live password strength ────────────────────────────────
  const strength = (() => {
    if (!newPw) return { score: 0, label: '', color: colors.border };
    let score = 0;
    if (newPw.length >= 8) score++;
    if (newPw.length >= 12) score++;
    if (/[A-Z]/.test(newPw)) score++;
    if (/[0-9]/.test(newPw)) score++;
    if (/[^A-Za-z0-9]/.test(newPw)) score++;
    if (score <= 2)
      return { score, label: 'Weak', color: colors.danger ?? '#EF4444' };
    if (score === 3)
      return { score, label: 'Fair', color: colors.warning ?? '#FFB800' };
    if (score === 4)
      return { score, label: 'Good', color: colors.primary };
    return { score, label: 'Strong', color: colors.success ?? '#10B981' };
  })();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!currentPw) errs.current = 'Enter your current password';
    if (!newPw) errs.new = 'Enter a new password';
    else if (newPw.length < 8) errs.new = 'Must be at least 8 characters';
    else if (newPw === currentPw) errs.new = 'Must differ from current password';
    if (!confirmPw) errs.confirm = 'Confirm your new password';
    else if (confirmPw !== newPw) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      // TODO: POST /auth/change-password
      await new Promise((r) => setTimeout(r, 700));
      Alert.alert('Success', 'Your password has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert('Failed', 'Could not update password. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const isDirty = !!currentPw || !!newPw || !!confirmPw;

  const handleBack = () => {
    if (isDirty) {
      Alert.alert(
        'Discard changes?',
        'Your password has not been updated.',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.md }}>
        <AppBar title="Change Password" onBack={handleBack} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero icon */}
        <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: `${colors.primary}1A`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Feather name="key" size={28} color={colors.primary} />
          </View>
          <Text
            variant="title"
            align="center"
            style={{ fontSize: 16, marginTop: spacing.sm }}
          >
            Update your password
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            align="center"
            style={{ fontSize: 12, marginTop: 4, paddingHorizontal: spacing.lg }}
          >
            Choose a strong password you haven't used before.
          </Text>
        </View>

        {/* ── Fields ──────────────────────────────────────── */}
        <View style={{ gap: spacing.md }}>
          <View>
            <Input
              label="Current password"
              placeholder="Enter current password"
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry={!showCurrent}
              error={errors.current}
            />
            <TouchableOpacity
              onPress={() => setShowCurrent((v) => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ alignSelf: 'flex-end', marginTop: 4 }}
            >
              <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
                {showCurrent ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>

          <View>
            <Input
              label="New password"
              placeholder="At least 8 characters"
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry={!showNew}
              error={errors.new}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 4,
                paddingHorizontal: 2,
              }}
            >
              {newPw ? (
                <Text
                  variant="caption"
                  style={{
                    fontSize: 11,
                    color: strength.color,
                    fontWeight: '600',
                  }}
                >
                  Strength: {strength.label}
                </Text>
              ) : (
                <View />
              )}
              <TouchableOpacity
                onPress={() => setShowNew((v) => !v)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
                  {showNew ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Strength bar */}
            {newPw ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: 4,
                  marginTop: 6,
                }}
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor:
                        i <= strength.score ? strength.color : colors.border,
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <View>
            <Input
              label="Confirm new password"
              placeholder="Re-enter new password"
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry={!showConfirm}
              error={errors.confirm}
            />
            <TouchableOpacity
              onPress={() => setShowConfirm((v) => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ alignSelf: 'flex-end', marginTop: 4 }}
            >
              <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
                {showConfirm ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Requirements */}
        <View
          style={{
            padding: spacing.sm + 2,
            borderRadius: 10,
            backgroundColor: colors.surfaceMuted ?? `${colors.primary}08`,
            gap: 6,
          }}
        >
          <Text
            variant="caption"
            color="textMuted"
            style={{
              fontSize: 10,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              marginBottom: 2,
            }}
          >
            Password tips
          </Text>
          {[
            'At least 8 characters',
            'Mix of letters and numbers',
            'Not the same as your current password',
          ].map((tip, i) => (
            <View
              key={i}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Feather name="check" size={11} color={colors.primary} />
              <Text variant="caption" color="textSecondary" style={{ fontSize: 11 }}>
                {tip}
              </Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button
            label={saving ? 'Updating…' : 'Update Password'}
            onPress={handleSubmit}
            size="md"
            disabled={saving || !isDirty}
            loading={saving}
          />
          <Button
            label="Cancel"
            variant="ghost"
            size="sm"
            onPress={handleBack}
            disabled={saving}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}