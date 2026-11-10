// Cleaner/screens/Profile/ProfileInfo.tsx
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

import ScreenContainer from '../../components/Shared/ScreenContainer';
import KeyboardAvoidingView from '../../components/Shared/KeyboardAvoidingView';
import Text from '../../components/Shared/Text';
import Button from '../../components/Shared/Button';
import BottomSelect from '../../components/Inputs/BottomSelect';
import Head from '../../components/Shared/Head';
import { useTheme } from '@theme';

const ProfileInfo = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const { unAuthenticated } = useSelector(state => state.data);
  const { user } = useSelector(state => state.user);
  const dispatch = useDispatch();

  useFocusEffect(useCallback(() => {}, []));

  const goToEditProfile = (id, title) => {
    navigation.navigate('editprofileinfo', { title, itemID: id });
  };

  const [showbottomSheet, setShowbottomSheet] = useState<string | false>(false);

  const handleContactSupport = () => {
    setShowbottomSheet(false);
    navigation.navigate('contactsupport');
  };

  /* ── Row primitive ─────────────────────────────────────────── */
  const Row = ({
    icon,
    label,
    value,
    onPress,
  }: {
    icon: React.ReactNode;
    label: string;
    value?: string | null;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
        },
      ]}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" weight="semibold" color="textPrimary">
          {label}
        </Text>
        <Text variant="bodySmall" color="textMuted" numberOfLines={1}>
          {value || '—'}
        </Text>
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        color={colors.textMuted}
        size={22}
      />
    </Pressable>
  );

  const Section = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <View style={{ marginBottom: 20 }}>
      <Text
        variant="caption"
        color="textMuted"
        style={{
          marginLeft: 4,
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.6,
          fontWeight: '600',
        }}
      >
        {title}
      </Text>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );

  const Divider = () => (
    <View
      style={{
        height: 1,
        backgroundColor: colors.border,
        marginLeft: 56, // aligns with text, not icon
      }}
    />
  );

  return (
    <ScreenContainer style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingHorizontal: 20,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingBottom: 4,
        }}
      >
        <Head
          pageTitle={t('profile.profile_information')}
          type={2}
          navigation={navigation}
        />
      </View>

      <KeyboardAvoidingView style={{ flex: 1, width: '100%' }}>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: spacing.md,
            paddingBottom: 60,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Contact ─────────────────────────── */}
          <Section title={t('profile2.contact_header')}>
            <Row
              icon={
                <MaterialCommunityIcons
                  name="email-outline"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('login.email_label')}
              value={user?.email}
              onPress={() => goToEditProfile('email', 'Email')}
            />
            <Divider />
            <Row
              icon={
                <MaterialCommunityIcons
                  name="phone"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('profile2.phone_header')}
              value={user?.phone}
              onPress={() => goToEditProfile('phone', 'Phone')}
            />
            <Divider />
            <Row
              icon={
                <MaterialCommunityIcons
                  name="home-outline"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('profile.label_address')}
              value={user?.address}
              onPress={() => goToEditProfile('address', 'Address')}
            />
            <Divider />
            <Row
              icon={
                <MaterialCommunityIcons
                  name="map-marker-distance"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('profile2.distance_in_km')}
              value={user?.distance ? `${user.distance} km` : '—'}
              onPress={() => goToEditProfile('distance', 'Distance')}
            />
          </Section>

          {/* ── Personal ────────────────────────── */}
          <Section title={t('profile2.personal_header')}>
            <Row
              icon={
                <Ionicons
                  name="person-outline"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('contactSupport.name_label')}
              value={user?.name}
              onPress={() => setShowbottomSheet('Name')}
            />
            <Divider />
            <Row
              icon={
                <MaterialCommunityIcons
                  name="human-male-female"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('contactSupport.label_gender')}
              value={
                unAuthenticated?.gender?.find(g => g.id === user?.gender_id)
                  ?.name
              }
              onPress={() => setShowbottomSheet('Gender')}
            />
            <Divider />
            <Row
              icon={
                <MaterialCommunityIcons
                  name="calendar"
                  size={22}
                  color={colors.primary}
                />
              }
              label={t('contactSupport.dob_label')}
              value={user?.dob}
              onPress={() => setShowbottomSheet('DOB')}
            />
          </Section>
        </ScrollView>
      </KeyboardAvoidingView>

      {showbottomSheet && (
        <BottomSelect
          snapPoints={[240]}
          handleShowbottomSheet={setShowbottomSheet}
        >
          <View style={{ paddingHorizontal: 8, paddingTop: 4 }}>
            <Text
              variant="h4"
              weight="bold"
              color="textPrimary"
              align="center"
              style={{ marginBottom: 6 }}
            >
              {`${showbottomSheet} can't be changed`}
            </Text>
            <Text
              variant="body"
              color="textMuted"
              align="center"
              style={{ marginBottom: 16, lineHeight: 20 }}
            >
              {t('profile2.verify_identity_note')}
            </Text>
            <Button
              pressed={handleContactSupport}
              text={t('contactSupport.title')}
              style={{
                borderRadius: 12,
                height: 48,
                backgroundColor: colors.primary,
              }}
            />
          </View>
        </BottomSelect>
      )}
    </ScreenContainer>
  );
};

export default ProfileInfo;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  rowIcon: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});