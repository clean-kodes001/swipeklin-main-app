// Customer/src/components/Profile/ChangePasswordScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Button, Screen, AppBar, Input } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { changePassword } from '../../state/actions/profile/changePassword';
import { processError } from '../../lib/feedback/processError';
import { processSuccess } from '../../lib/feedback/processSuccess';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ChangePassword'>;

export default function ChangePasswordScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const userPending = useSelector((s: RootState) => s.user.pending);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const strength = (() => {
    if (!newPw)
      return { score: 0, label: '', color: colors.border };
    let score = 0;
    if (newPw.length >= 8) score++;
    if (newPw.length >= 12) score++;
    if (/[A-Z]/.test(newPw)) score++;
    if (/[0-9]/.test(newPw)) score++;
    if (/[^A-Za-z0-9]/.test(newPw)) score++;
    if (score <= 2)
      return {
        score,
        label: t('change_password.strength_weak', { defaultValue: 'Weak' }),
        color: colors.danger ?? '#EF4444',
      };
    if (score === 3)
      return {
        score,
        label: t('change_password.strength_fair', { defaultValue: 'Fair' }),
        color: colors.warning ?? '#FFB800',
      };
    if (score === 4)
      return {
        score,
        label: t('change_password.strength_good', { defaultValue: 'Good' }),
        color: colors.primary,
      };
    return {
      score,
      label: t('change_password.strength_strong', { defaultValue: 'Strong' }),
      color: colors.success ?? '#10B981',
    };
  })();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!currentPw)
      errs.current = t('change_password.validation.current_required', {
        defaultValue: 'Enter your current password',
      });
    if (!newPw)
      errs.new = t('change_password.validation.new_required', {
        defaultValue: 'Enter a new password',
      });
    else if (newPw.length < 8)
      errs.new = t('change_password.validation.min_length', {
        defaultValue: 'Must be at least 8 characters',
      });
    else if (newPw === currentPw)
      errs.new = t('change_password.validation.must_differ', {
        defaultValue: 'Must differ from current password',
      });
    if (!confirmPw)
      errs.confirm = t('change_password.validation.confirm_required', {
        defaultValue: 'Confirm your new password',
      });
    else if (confirmPw !== newPw)
      errs.confirm = t('change_password.validation.mismatch', {
        defaultValue: 'Passwords do not match',
      });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await dispatch(
        changePassword({
          current_password: currentPw,
          new_password: newPw,
          new_password_confirmation: confirmPw,
        }),
      ).unwrap();
      processSuccess(
        t('change_password.success', {
          defaultValue: 'Your password has been updated.',
        }),
      );
      navigation.goBack();
    } catch (err) {
      processError(err);
    } finally {
      setSaving(false);
    }
  };

  const isDirty = !!currentPw || !!newPw || !!confirmPw;

  const handleBack = () => {
    if (isDirty) {
      Alert.alert(
        t('change_password.discard_title', {
          defaultValue: 'Discard changes?',
        }),
        t('change_password.discard_body', {
          defaultValue: 'Your password has not been updated.',
        }),
        [
          {
            text: t('change_password.keep_editing', {
              defaultValue: 'Keep editing',
            }),
            style: 'cancel',
          },
          {
            text: t('change_password.discard', { defaultValue: 'Discard' }),
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } else {
      navigation.goBack();
    }
  };

  const passwordTips = [
    t('change_password.tips.min_length', {
      defaultValue: 'At least 8 characters',
    }),
    t('change_password.tips.mix', {
      defaultValue: 'Mix of letters and numbers',
    }),
    t('change_password.tips.different', {
      defaultValue: 'Not the same as your current password',
    }),
  ];

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.md }}>
        <AppBar
          title={t('change_password.title', {
            defaultValue: 'Change Password',
          })}
          onBack={handleBack}
        />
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
            {t('change_password.heading', {
              defaultValue: 'Update your password',
            })}
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            align="center"
            style={{
              fontSize: 12,
              marginTop: 4,
              paddingHorizontal: spacing.lg,
            }}
          >
            {t('change_password.subheading', {
              defaultValue:
                "Choose a strong password you haven't used before.",
            })}
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          <View>
            <Input
              label={t('change_password.current_label', {
                defaultValue: 'Current password',
              })}
              placeholder={t('change_password.current_placeholder', {
                defaultValue: 'Enter current password',
              })}
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry={!showCurrent}
              error={errors.current}
            />
            <TouchableOpacity
              onPress={() => setShowCurrent(v => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ alignSelf: 'flex-end', marginTop: 4 }}
            >
              <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
                {showCurrent
                  ? t('common.hide', { defaultValue: 'Hide' })
                  : t('common.show', { defaultValue: 'Show' })}
              </Text>
            </TouchableOpacity>
          </View>

          <View>
            <Input
              label={t('change_password.new_label', {
                defaultValue: 'New password',
              })}
              placeholder={t('change_password.new_placeholder', {
                defaultValue: 'At least 8 characters',
              })}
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
                  {t('change_password.strength_label', {
                    label: strength.label,
                    defaultValue: 'Strength: {{label}}',
                  })}
                </Text>
              ) : (
                <View />
              )}
              <TouchableOpacity
                onPress={() => setShowNew(v => !v)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text
                  variant="caption"
                  color="primary"
                  style={{ fontSize: 12 }}
                >
                  {showNew
                    ? t('common.hide', { defaultValue: 'Hide' })
                    : t('common.show', { defaultValue: 'Show' })}
                </Text>
              </TouchableOpacity>
            </View>

            {newPw ? (
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
                {[1, 2, 3, 4, 5].map(i => (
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
              label={t('change_password.confirm_label', {
                defaultValue: 'Confirm new password',
              })}
              placeholder={t('change_password.confirm_placeholder', {
                defaultValue: 'Re-enter new password',
              })}
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry={!showConfirm}
              error={errors.confirm}
            />
            <TouchableOpacity
              onPress={() => setShowConfirm(v => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ alignSelf: 'flex-end', marginTop: 4 }}
            >
              <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
                {showConfirm
                  ? t('common.hide', { defaultValue: 'Hide' })
                  : t('common.show', { defaultValue: 'Show' })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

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
            {t('change_password.tips_title', {
              defaultValue: 'Password tips',
            })}
          </Text>
          {passwordTips.map((tip, i) => (
            <View
              key={i}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Feather name="check" size={11} color={colors.primary} />
              <Text
                variant="caption"
                color="textSecondary"
                style={{ fontSize: 11 }}
              >
                {tip}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button
            label={
              saving
                ? t('change_password.updating', {
                    defaultValue: 'Updating…',
                  })
                : t('change_password.submit', {
                    defaultValue: 'Update Password',
                  })
            }
            onPress={handleSubmit}
            size="md"
            disabled={saving || userPending || !isDirty}
            loading={saving}
          />
          <Button
            label={t('common.cancel', { defaultValue: 'Cancel' })}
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