// Customer/src/components/Home/HomeModals.tsx
import React, { useMemo, useRef, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
  Animated,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

import { radius, useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Button, Text } from '@ui';
import type { CleanExtras, CleanRooms, CleanType } from '../../domain/models/clean';

import RoomCounterGrid from './RoomCounterGrid';
import ExtrasGrid from './ExtrasGrid';
import ScheduleSelector from './ScheduleSelector';
import {
  FrequencyValue,
  RECURRING_OPTIONS,
} from './HomeSheet';
import type { TimeValue } from '../../ui/pickers/TimePicker';

/* ────────────── Shared UI Components ────────────── */

// Smooth bouncy animation wrapper for the modals
const AnimatedModalContent: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => {
  const scale = useRef(new Animated.Value(0.95)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, damping: 20, stiffness: 200, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[{ flex: 1, transform: [{ scale }], opacity }, style]}>
      {children}
    </Animated.View>
  );
};

const TopNavBar = ({ title, onClose, insetsTop, colors }: any) => (
  <View style={{
    paddingTop: insetsTop + 8, paddingBottom: 12,
    paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', gap: 16,
  }}>
    <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
      <Feather name="x" size={26} color={colors.textPrimary} />
    </TouchableOpacity>
    <Text style={{ fontSize: 20, flex: 1, fontWeight: '700', color: colors.textPrimary }}>
      {title}
    </Text>
  </View>
);

/* ────────────── Service Picker ────────────── */

interface ServiceModalProps {
  visible: boolean;
  insetsTop: number;
  insetsBottom: number;
  cleanTypes: CleanType[];
  cleanType?: CleanType;
  rooms: CleanRooms;
  extras: CleanExtras;
  onSelectType: (c: CleanType) => void;
  onChangeRooms: (r: CleanRooms) => void;
  onChangeExtras: (e: CleanExtras) => void;
  onClose: () => void;
}

const CLEAN_DESCRIPTIONS: Record<string, {
  summary: string;
  sections: { title: string; body: string }[];
}> = {
  basic: {
    summary: 'Regular maintenance clean. Vacuum, mop, dust, wipe surfaces.',
    sections: [
      { title: 'Washrooms', body: 'Vacuum, mop floors, light clean fixtures.' },
      { title: 'Kitchen', body: 'Vacuum, mop floors, exterior clean cabinets, counters, sink, appliances.' },
      { title: 'Bedrooms', body: 'Vacuum, mop floors, light dusting.' },
      { title: 'Living / dining', body: 'Vacuum, mop floors, light dusting.' },
      { title: 'Laundry room', body: 'Vacuum and dust only.' },
    ],
  },
  deep: {
    summary: 'Intensive clean. Everything in Basic + deep scrubbing, baseboards, air vents.',
    sections: [
      { title: 'Washrooms', body: 'Deep clean fixtures, cabinets inside + out, baseboards, air vents.' },
      { title: 'Kitchen', body: 'Deep clean counters, backsplash, cabinets inside, all appliances inside + out.' },
      { title: 'Bedrooms', body: 'Dust window frames, walls, air vents, baseboards.' },
      { title: 'Living / dining', body: 'Clean wall + baseboard stains.' },
      { title: 'General fixtures', body: 'Doors, ceiling fans, heating boards, power outlets, stairs.' },
    ],
  },
  move: {
    summary: 'Move-in / move-out clean. End-of-lease level detail throughout the home.',
    sections: [
      { title: 'Washrooms', body: 'Deep clean fixtures, cabinets, baseboards, air vents.' },
      { title: 'Kitchen', body: 'Deep clean counters, backsplash, cabinets, fridge + dishwasher exterior.' },
      { title: 'Bedrooms', body: 'Dust window frames, air vents.' },
      { title: 'Living / dining', body: 'Vacuum, mop floors.' },
      { title: 'General fixtures', body: 'Doors, ceiling fans, heating boards, outlets, stairs.' },
    ],
  },
};

export const ServicePickerModal: React.FC<ServiceModalProps> = ({
  visible, insetsTop, insetsBottom, cleanTypes, cleanType, rooms, extras,
  onSelectType, onChangeRooms, onChangeExtras, onClose,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useAppTranslation();

  const roomCount = Object.values(rooms).reduce((n, v) => n + v, 0);
  const extraCount = Object.values(extras).reduce((n, v) => n + v, 0);

  const desc = useMemo(() => {
    if (!cleanType) return null;
    const key = cleanType.id === 1 ? 'basic' : cleanType.id === 2 ? 'deep' : 'move';
    return CLEAN_DESCRIPTIONS[key];
  }, [cleanType]);

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="pageSheet" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <AnimatedModalContent>
          <TopNavBar
            title={t('home.service_modal.title', { defaultValue: 'Choose your service' })}
            onClose={onClose}
            insetsTop={insetsTop}
            colors={colors}
          />

          <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: Math.max(insetsBottom, spacing.lg) + 100 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', marginBottom: spacing.md, color: colors.textPrimary }}>
              {t('home.service_modal.pick_a_service', { defaultValue: 'Pick a service' })}
            </Text>
            
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl }}>
              {cleanTypes.map(type => {
                const active = cleanType?.id === type.id;
                return (
                  <Pressable
                    key={type.id}
                    onPress={() => onSelectType(type)}
                    style={{
                      flex: 1, paddingVertical: 14, paddingHorizontal: 8,
                      borderRadius: 16,
                      borderWidth: 1.5,
                      borderColor: active ? colors.primary : '#E5E7EB',
                      backgroundColor: active ? `${colors.primary}0A` : '#FFFFFF',
                      alignItems: 'center', justifyContent: 'center',
                    
                    }}>
                    <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '700', textAlign: 'center', color: active ? colors.primary : colors.textPrimary }}>
                      {type.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {desc && (
              <View style={{ marginBottom: spacing.xl }}>
                <Text style={{ fontSize: 14, fontWeight: '700', marginBottom: spacing.md, color: colors.textPrimary }}>
                  {t('home.service_modal.whats_included', { defaultValue: "What's included" })}
                </Text>
                <View style={{ padding: 16, borderRadius: 16, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#F3F4F6', gap: 12 }}>
                  <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>
                    {desc.summary}
                  </Text>
                  <View style={{ height: 1, backgroundColor: '#E5E7EB' }} />
                  {desc.sections.map((s, i) => (
                    <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                      <Feather name="check-circle" size={16} color={colors.primary} style={{ marginTop: 2 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>{s.title}</Text>
                        <Text style={{ fontSize: 12, lineHeight: 18, marginTop: 2, color: colors.textSecondary }}>{s.body}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={{ marginBottom: spacing.xl }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                  {t('home.service_modal.how_many_rooms', { defaultValue: 'How many rooms?' })}
                </Text>
                <View style={{ backgroundColor: `${colors.primary}15`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                    {t('home.service_modal.selected_count', { count: roomCount, defaultValue: '{{count}} selected' })}
                  </Text>
                </View>
              </View>
              <View style={{ gap: spacing.sm }}>
                <RoomCounterGrid rooms={rooms} onChange={onChangeRooms} page={0} />
                <RoomCounterGrid rooms={rooms} onChange={onChangeRooms} page={1} />
              </View>
            </View>

            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                  {t('home.service_modal.extras_optional', { defaultValue: 'Extras (optional)' })}
                </Text>
                <View style={{ backgroundColor: `${colors.primary}15`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                    {t('home.service_modal.selected_count', { count: extraCount, defaultValue: '{{count}} selected' })}
                  </Text>
                </View>
              </View>

                <View style={{ padding: 16, marginBottom: spacing.md, borderRadius: 16, backgroundColor: '#F3F4F6', flexDirection: 'row', gap: 12 }}>
                  <Feather name="info" size={20} color={colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                      {t('home.service_modal.extras_how_it_works', { defaultValue: 'How extras work' })}
                    </Text>
                    <Text style={{ fontSize: 13, lineHeight: 18, color: colors.textSecondary }}>
                      <Text style={{ fontWeight: '800', color: colors.textPrimary }}>0</Text> = {t('home.service_modal.extras_zero_hint', { defaultValue: 'clean outside of the appliances only' })}
                    </Text>
                    <Text style={{ fontSize: 13, lineHeight: 18, color: colors.textSecondary, marginTop: 2 }}>
                      <Text style={{ fontWeight: '800', color: colors.textPrimary }}>1</Text> = {t('home.service_modal.extras_one_hint', { defaultValue: 'cleaning inside and outside of the appliances' })}
                    </Text>
                  </View>
                </View>
            
              <ExtrasGrid extras={extras} onChange={onChangeExtras} page={0} />
            </View>
          </ScrollView>

          {/* Floating Action Footer */}
          <View style={{
            position: 'absolute', left: 0, right: 0, bottom: 0,
            paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: Math.max(insetsBottom, spacing.lg),
            backgroundColor: 'rgba(255,255,255,0.95)',
            borderTopWidth: 1, borderTopColor: '#F3F4F6',
          }}>
            <Button label={t('common.done', { defaultValue: 'Done' })} onPress={onClose} size="lg" />
          </View>
        </AnimatedModalContent>
      </View>
    </Modal>
  );
};

/* ────────────── Schedule Picker (Redesigned) ────────────── */

interface ScheduleModalProps {
  visible: boolean;
  insetsTop: number;
  insetsBottom: number;
  frequency: FrequencyValue;
  date: Date | null;
  time: TimeValue;
  frequencyId?: number;
  notes: string;
  isOneTime: boolean;
  onFrequency: (v: FrequencyValue) => void;
  onDate: (d: Date | null) => void;
  onTime: (t: TimeValue) => void;
  onFrequencyId: (id?: number) => void;
  onNotes: (n: string) => void;
  onClose: () => void;
}

export const SchedulePickerModal: React.FC<ScheduleModalProps> = ({
  visible, insetsTop, insetsBottom, frequency, date, time, frequencyId,
  notes, isOneTime, onFrequency, onDate, onTime, onFrequencyId, onNotes, onClose,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="pageSheet" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#FFFFFF' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AnimatedModalContent>
          <TopNavBar
            title={isOneTime
              ? t('home.schedule_modal.how_often_title', { defaultValue: 'How often?' })
              : t('home.schedule_modal.schedule_title', { defaultValue: 'Schedule' })}
            onClose={onClose}
            insetsTop={insetsTop}
            colors={colors}
          />

          <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: Math.max(insetsBottom, spacing.lg) + 120 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', marginBottom: spacing.md, color: colors.textPrimary }}>
              {t('home.schedule_modal.how_often_label', { defaultValue: 'How often?' })}
            </Text>

            {/* Pill-style selector matching screenshot */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: spacing.xl }}>
              {(['one_time', 'recurring', 'custom'] as const).map(kind => {
                const active = frequency.kind === kind;
                const label = kind === 'one_time'
                  ? t('home.frequency.instant', { defaultValue: 'Instant' })
                  : kind === 'recurring'
                  ? t('home.frequency.recurring', { defaultValue: 'Recurring' })
                  : t('home.frequency.custom', { defaultValue: 'Custom' });

                const iconName = kind === 'one_time' ? 'zap' : kind === 'recurring' ? 'calendar' : 'sliders';

                return (
                  <Pressable
                    key={kind}
                    onPress={() => onFrequency({ kind, interval: kind === 'recurring' ? frequency.interval ?? 'weekly' : undefined })}
                    style={{
                      flex: 1, paddingVertical: 12, paddingHorizontal: 8,
                      borderRadius: 16, borderWidth: 1.5,
                      borderColor: active ? colors.primary : '#E5E7EB',
                      backgroundColor: active ? `${colors.primary}0A` : '#FFFFFF',
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}>
                    <Feather name={iconName as any} size={16} color={active ? colors.primary : colors.textPrimary} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: active ? colors.primary : colors.textPrimary }}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Custom Info Banner matching screenshot */}
            {frequency.kind === 'one_time' && (
              <View style={{
                padding: 20, borderRadius: 20, backgroundColor: '#F8F5FE',
                flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: spacing.xl,
              }}>
                <View style={{
                  width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF',
                  alignItems: 'center', justifyContent: 'center',
                  shadowColor: colors.primary, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
                }}>
                  <Feather name="clock" size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary, marginBottom: 4 }}>
                    {t('home.schedule_modal.schedule_for_you_title', { defaultValue: "Need a cleaner now?" })}
                  </Text>
                  <Text style={{ fontSize: 13, lineHeight: 19, color: colors.textPrimary }}>
                    {t('home.schedule_modal.schedule_for_you_body', {
                      defaultValue: "Book now and we'll immediately find an available cleaner nearby. Your cleaner could be at your doorstep in minutes!",
                    })}
                  </Text>
                </View>
              </View>
            )} 

            {frequency.kind === 'recurring' && (
              <View style={{ gap: 10, marginBottom: spacing.xl }}>
                {RECURRING_OPTIONS.map(opt => {
                  const active = frequency.interval === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => onFrequency({ kind: 'recurring', interval: opt.key })}
                      style={{
                        flexDirection: 'row', alignItems: 'center',
                        paddingVertical: 14, paddingHorizontal: 16,
                        borderRadius: 16,
                        backgroundColor: active ? `${colors.primary}0A` : '#FFFFFF',
                        borderWidth: 1.5, borderColor: active ? colors.primary : '#E5E7EB',
                      }}>
                      <View style={{
                        width: 22, height: 22, borderRadius: 11,
                        borderWidth: 2, borderColor: active ? colors.primary : '#D1D5DB',
                        alignItems: 'center', justifyContent: 'center', marginRight: 12,
                      }}>
                        {active && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: active ? '700' : '600', color: active ? colors.primary : colors.textPrimary }}>
                          {t(opt.labelKey, { defaultValue: opt.labelDefault })}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {t(opt.hintKey, { defaultValue: opt.hintDefault })}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {(frequency.kind === 'recurring' || frequency.kind === 'custom') && (
              <View style={{ marginBottom: spacing.xl }}>
                <Text style={{ fontSize: 14, fontWeight: '700', marginBottom: spacing.md, color: colors.textPrimary }}>
                  {frequency.kind === 'custom'
                    ? t('home.schedule_modal.scheduled_date_time', { defaultValue: 'Scheduled date & time' })
                    : t('home.schedule_modal.start_date_time', { defaultValue: 'Start date & time' })}
                </Text>
                <ScheduleSelector
                  date={date} time={time} frequencyId={frequencyId}
                  onDate={onDate} onTime={onTime} onFrequency={onFrequencyId}
                />
              </View>
            )}

            {/* Custom Text Input styling */}
            <View>
              <Text style={{ fontSize: 14, fontWeight: '700', marginBottom: spacing.sm, color: colors.textPrimary }}>
                {t('home.schedule_modal.notes_optional', { defaultValue: 'Notes (optional)' })}
              </Text>
              <TextInput
                placeholder={t('home.schedule_modal.notes_placeholder', { defaultValue: 'Anything the cleaner should know?' })}
                placeholderTextColor="#9CA3AF"
                value={notes}
                onChangeText={onNotes}
                multiline
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1.5,
                  borderColor: isFocused ? colors.primary : '#E5E7EB',
                  borderRadius: 16,
                  padding: 16,
                  minHeight: 100,
                  fontSize: 15,
                  color: colors.textPrimary,
                  textAlignVertical: 'top',
                  shadowColor: isFocused ? colors.primary : '#000',
                  shadowOpacity: isFocused ? 0.1 : 0,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: isFocused ? 3 : 0,
                }}
              />
            </View>
          </ScrollView>

          {/* Floating Action Footer */}
          <View style={{
            position: 'absolute', left: 0, right: 0, bottom: 0,
            paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: Math.max(insetsBottom, spacing.lg),
            backgroundColor: 'rgba(255,255,255,0.95)',
            borderTopWidth: 1, borderTopColor: '#F3F4F6',
          }}>
            <Button label={t('common.done', { defaultValue: 'Done' })} onPress={onClose} size="lg" />
          </View>
        </AnimatedModalContent>
      </KeyboardAvoidingView>
    </Modal>
  );
};

/* ────────────── No-cleaner modal (Upgraded) ────────────── */

interface NoCleanerModalProps {
  visible: boolean;
  onTryAgain: () => void;
  onContactMe: () => void;
  onCancel: () => void;
  tryAgainLoading?: boolean;
  contactMeLoading?: boolean;
}

export const NoCleanerModal: React.FC<NoCleanerModalProps> = ({
  visible,
  onTryAgain,
  onContactMe,
  onCancel,
  tryAgainLoading = false,
  contactMeLoading = false,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();

  const anyLoading = tryAgainLoading || contactMeLoading;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={anyLoading ? () => {} : onCancel}
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg }}>
        <View style={{
          width: '100%', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, alignItems: 'center',
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 10,
        }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36, backgroundColor: `${colors.primary}10`,
            alignItems: 'center', justifyContent: 'center', marginBottom: 20,
          }}>
            <Feather name="user-x" size={36} color={colors.primary} />
          </View>

          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 12, textAlign: 'center' }}>
            {t('home.no_cleaner.title', { defaultValue: 'No Cleaner Available!' })}
          </Text>
          <Text style={{ fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 24 }}>
            {t('home.no_cleaner.body', {
              defaultValue: 'There is no cleaner available at your location at this time. You can try searching again, click on contact me and a member of our team will contact you to schedule your request, or cancel request.',
            })}
          </Text>

          <View style={{ width: '100%', gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity
                onPress={onTryAgain}
                disabled={anyLoading}
                activeOpacity={0.85}
                style={{
                  flex: 1, height: 52, borderRadius: 14,
                  backgroundColor: colors.success ?? '#10B981',
                  alignItems: 'center', justifyContent: 'center',
                  opacity: anyLoading ? 0.7 : 1,
                }}>
                {tryAgainLoading ? <ActivityIndicator size="small" color="#FFF" /> : (
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFF' }}>
                    {t('home.no_cleaner.try_again', { defaultValue: 'Try again' })}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onContactMe}
                disabled={anyLoading}
                activeOpacity={0.85}
                style={{
                  flex: 1, height: 52, borderRadius: 14,
                  backgroundColor: colors.primary,
                  alignItems: 'center', justifyContent: 'center',
                  opacity: anyLoading ? 0.7 : 1,
                }}>
                {contactMeLoading ? <ActivityIndicator size="small" color="#FFF" /> : (
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFF' }}>
                    {t('home.no_cleaner.contact_me', { defaultValue: 'Contact Me' })}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={onCancel}
              disabled={anyLoading}
              activeOpacity={0.85}
              style={{ height: 52, alignItems: 'center', justifyContent: 'center', opacity: anyLoading ? 0.5 : 1, marginTop: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textMuted }}>
                {t('common.cancel', { defaultValue: 'Cancel' })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};