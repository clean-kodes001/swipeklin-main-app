// Cleaner/components/Onboarding/StepsBar.tsx
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { showToast } from '../../utils/showToast';
import { useTheme } from '@theme';

function StepsTopbar() {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const { colors } = theme;

  const { user, onboardingStatus } = useSelector((s: any) => s.user);
  const { completeProfileStage: active, avatar } = useSelector(
    (s: any) => s.profile,
  );

  // A profile photo is mandatory before the biodata step. Mirror Step2's rule:
  // an existing real avatar satisfies it, unless the admin flagged the photo for
  // re-upload, in which case a freshly provided image (profile.avatar) is required.
  const requiredBioFields = Array.isArray(
    onboardingStatus?.onboarding_status?.required_bio_fields,
  )
    ? onboardingStatus.onboarding_status.required_bio_fields
    : [];
  const requiresNewAvatar = requiredBioFields.includes('avatar');
  const hasExistingPhoto = user?.has_real_avatar ?? !!user?.avatar;
  const photoSatisfied = (!requiresNewAvatar && hasExistingPhoto) || !!avatar;

  // Step4 is complete when insurance_link exists.
  const documentsSubmitted = user?.document?.insurance_link?.length > 5;

  // Training completion gates the final step.
  const trainingCompleted = user?.document?.training_status === 1;

  // Rejected / needs-resubmit flow unlocks steps 1–4 again.
  const needsUpdate =
    onboardingStatus?.onboarding_status?.bio_data === 1 ||
    onboardingStatus?.onboarding_status?.bio_data === true ||
    onboardingStatus?.onboarding_status?.document_upload === 1 ||
    onboardingStatus?.onboarding_status?.document_upload === true;

  // Steps 1–4 disabled only when docs are submitted, training isn't done,
  // and the user is not in the rejected/update flow.
  const isStep1To4Disabled =
    documentsSubmitted && !trainingCompleted && !needsUpdate;

  return (
    <View
      style={{
        flexDirection: 'row',
        paddingVertical: 40,
        paddingHorizontal: 20,
      }}
    >
      {/* Step 1 — Email */}
      <TouchableOpacity
        disabled={isStep1To4Disabled}
        onPress={() => navigation.navigate('step1')}
        style={[
          styles.iconContainer,
          { backgroundColor: colors.primary },
          isStep1To4Disabled && styles.nonactive,
        ]}
      >
        <MaterialCommunityIcons
          color={colors.onPrimary}
          size={24}
          name="email-check-outline"
        />
      </TouchableOpacity>

      <View
        style={[
          styles.line,
          { borderColor: colors.primary },
          active >= 2 ? null : styles.nonactive,
        ]}
      />

      {/* Step 2 — Photo */}
      <TouchableOpacity
        disabled={isStep1To4Disabled}
        onPress={() => navigation.navigate('step2')}
        style={[
          styles.iconContainer,
          { backgroundColor: colors.primary },
          active >= 2 && !isStep1To4Disabled ? null : styles.nonactive,
        ]}
      >
        <MaterialIcons color={colors.onPrimary} size={24} name="add-a-photo" />
      </TouchableOpacity>

      <View
        style={[
          styles.line,
          { borderColor: colors.primary },
          active >= 3 ? null : styles.nonactive,
        ]}
      />

      {/* Step 3 — Biodata */}
      <TouchableOpacity
        disabled={isStep1To4Disabled}
        onPress={() => {
          if (!photoSatisfied) {
            showToast({ type: 0, message: t('onboarding.photo_required') });
            navigation.navigate('step2');
            return;
          }
          navigation.navigate('step3');
        }}
        style={[
          styles.iconContainer,
          { backgroundColor: colors.primary },
          (active >= 3 ||
            user?.first_name ||
            user?.document?.insurance_link?.length > 5) &&
          !isStep1To4Disabled
            ? null
            : styles.nonactive,
        ]}
      >
        <MaterialCommunityIcons
          color={colors.onPrimary}
          size={24}
          name="account-details"
        />
      </TouchableOpacity>

      <View
        style={[
          styles.line,
          { borderColor: colors.primary },
          active >= 4 ? null : styles.nonactive,
        ]}
      />

      {/* Step 4 — Documents */}
      <TouchableOpacity
        disabled={!user?.first_name || isStep1To4Disabled}
        onPress={() => navigation.navigate('step4')}
        style={[
          styles.iconContainer,
          { backgroundColor: colors.primary },
          (active >= 4 || user?.document?.insurance_link?.length > 5) &&
          !isStep1To4Disabled
            ? null
            : styles.nonactive,
        ]}
      >
        <MaterialIcons color={colors.onPrimary} size={24} name="verified" />
      </TouchableOpacity>

      <View
        style={[
          styles.line,
          { borderColor: colors.primary },
          active >= 5 ? null : styles.nonactive,
        ]}
      />

      {/* Step 5 — Training */}
      <TouchableOpacity
        disabled={!user?.profile && !documentsSubmitted}
        onPress={() => navigation.navigate('step5')}
        style={[
          styles.iconContainer,
          { backgroundColor: colors.primary },
          active >= 5 || user?.profile === true || documentsSubmitted
            ? null
            : styles.nonactive,
        ]}
      >
        <MaterialIcons
          color={colors.onPrimary}
          size={24}
          name="ondemand-video"
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 45,
    height: 45,
    borderRadius: 50,
    marginBottom: -22,
  },
  line: {
    flex: 1,
    borderBottomWidth: 2,
  },
  nonactive: {
    opacity: 0.5,
  },
});

export default StepsTopbar;