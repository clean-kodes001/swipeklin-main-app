// Customer/src/components/Amend/AmendGlobalSheet.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Avatar, Button, Divider, Text } from '@ui';
import { formatMoney } from '../../lib/format';
import { getActiveCleaner } from '../../lib/activeCleaner';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { acceptAmend } from '../../state/actions/dashboard/acceptAmend';
import { declineAmend } from '../../state/actions/dashboard/declineAmend';
import { getClean } from '../../state/actions/dashboard/getClean';
import { playSound } from '../../../../audio-engine';
import NEW_RIDE_ALERT_SOUND from '../../../../sounds/ride-alert';

const AMEND_TIMEOUT_S = 60;

const ROOM_API_MAP: Record<string, string> = {
  bedrooms: 'bedrooms',
  washrooms: 'washrooms',
  kitchens: 'kitchens',
  otherRooms: 'otherrooms',
  livingRooms: 'livingrooms',
  diningRooms: 'dinningrooms',
  laundryRooms: 'laundryrooms',
  officeRooms: 'officerooms',
};

const ROOM_LABELS: Record<string, string> = {
  bedrooms: 'Bedrooms',
  washrooms: 'Washrooms',
  kitchens: 'Kitchens',
  otherRooms: 'Other Rooms',
  livingRooms: 'Living / Family Rooms',
  diningRooms: 'Dining Rooms',
  laundryRooms: 'Laundry Rooms',
  officeRooms: 'Office / Den',
};

const EXTRA_API_MAP: Record<string, string> = {
  refrigerators: 'refridgerator',
  stoves: 'stove',
  dishWasher: 'dish_washer',
  microwave: 'microwave',
};

const EXTRA_LABELS: Record<string, string> = {
  refrigerators: 'Refrigerators',
  stoves: 'Stoves',
  dishWasher: 'Dishwasher',
  microwave: 'Microwave',
};

const AMBER = '#D97706';
const AMBER_BG = '#FEF3C7';
const AMBER_TEXT = '#92400E';
const GREEN = '#10B981';
const RED = '#EF4444';

// ─── Circular countdown ring ────────────────────────────────────────────────
const CountdownRing: React.FC<{
  progress: number;
  seconds: number;
  size?: number;
}> = ({ progress, seconds, size = 52 }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const dots = 24;
  const active = Math.round(clamped * dots);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: dots }).map((_, i) => {
        const angle = (i / dots) * Math.PI * 2 - Math.PI / 2;
        const r = size / 2 - 3;
        const x = Math.cos(angle) * r + size / 2 - 1;
        const y = Math.sin(angle) * r + size / 2 - 1;
        const isActive = i < active;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: 3,
              height: 3,
              borderRadius: 1.5,
              backgroundColor: isActive ? AMBER : '#E5E7EB',
            }}
          />
        );
      })}
      <Text style={{ fontSize: 16, fontWeight: '800', color: AMBER }}>
        {String(Math.max(0, seconds)).padStart(2, '0')}
      </Text>
    </View>
  );
};

// ─── Change pill ────────────────────────────────────────────────────────────
const ChangePill: React.FC<{ delta: number }> = ({ delta }) => {
  if (delta === 0) return null;
  const up = delta > 0;
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: up ? AMBER_BG : '#DCFCE7',
        marginLeft: 6,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: '700', color: up ? AMBER_TEXT : '#166534' }}>
        {up ? '+' : ''}
        {delta}
      </Text>
    </View>
  );
};

// ─── Diff row ───────────────────────────────────────────────────────────────
const DiffRow: React.FC<{
  label: string;
  before: number;
  after: number;
  colors: any;
}> = ({ label, before, after, colors }) => {
  const changed = before !== after;
  const delta = after - before;

  return (
    <View
      style={{
        width: '48%',
        marginBottom: 14,
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: changed ? AMBER_BG : 'transparent',
      }}
    >
      <Text style={{ fontSize: 11, color: changed ? AMBER_TEXT : colors.textMuted, fontWeight: '600' }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 2, flexWrap: 'wrap' }}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: '800',
            color: changed ? AMBER_TEXT : colors.textPrimary,
          }}
        >
          {after}
        </Text>
        {changed && (
          <Text
            style={{
              fontSize: 11,
              color: colors.textMuted,
              textDecorationLine: 'line-through',
              marginLeft: 6,
            }}
          >
            was {before}
          </Text>
        )}
        <ChangePill delta={changed ? delta : 0} />
      </View>
    </View>
  );
};

// ─── Price comparison card — the redesigned hero ─────────────────────────
// This is the block Morgan asked to make unambiguous. Layout:
//
//   ┌─────────────────────────────────────────┐
//   │  ● PRICE UPDATE            +$12.40 MORE │
//   │                                          │
//   │  ┌───────────────┐   →   ┌──────────────┐│
//   │  │ WAS           │       │ NOW          ││
//   │  │ $148.60       │       │ $161.00      ││
//   │  └───────────────┘       └──────────────┘│
//   │                                          │
//   │  Both amounts include tax                │
//   └─────────────────────────────────────────┘
const PriceComparison: React.FC<{
  before: number;
  after: number;
  currency: string;
  colors: any;
  spacing: any;
}> = ({ before, after, currency, colors, spacing }) => {
  const delta = after - before;
  const up = delta > 0;

  return (
    <View
      style={{
        borderRadius: 16,
        backgroundColor: AMBER_BG,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: '#FCD34D',
      }}
    >
      {/* Header row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Feather name="dollar-sign" size={14} color={AMBER_TEXT} />
          <Text
            style={{
              fontSize: 11,
              fontWeight: '800',
              color: AMBER_TEXT,
              letterSpacing: 1.2,
            }}
          >
            PRICE UPDATE
          </Text>
        </View>

        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: up ? '#FEE2E2' : '#DCFCE7',
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: '800',
              color: up ? '#991B1B' : '#166534',
            }}
          >
            {up ? '+' : ''}
            {formatMoney(delta, currency)} {up ? 'MORE' : 'LESS'}
          </Text>
        </View>
      </View>

      {/* Side-by-side price tiles with arrow between */}
      <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
        {/* Was tile */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            paddingVertical: 12,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: '#FDE68A',
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: '800',
              color: colors.textMuted,
              letterSpacing: 1.1,
              marginBottom: 4,
            }}
          >
            WAS
          </Text>
          <Text
            style={{ fontSize: 22, fontWeight: '700', color: colors.textPrimary }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatMoney(before, currency)}
          </Text>
        </View>

        {/* Arrow */}
        <View
          style={{
            width: 32,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="arrow-right" size={18} color={AMBER_TEXT} />
        </View>

        {/* Now tile */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#FFFBEB',
            borderRadius: 12,
            paddingVertical: 12,
            paddingHorizontal: 12,
            borderWidth: 1.5,
            borderColor: AMBER,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: '800',
              color: AMBER_TEXT,
              letterSpacing: 1.1,
              marginBottom: 4,
            }}
          >
            NOW
          </Text>
          <Text
            style={{ fontSize: 26, fontWeight: '900', color: AMBER_TEXT }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatMoney(after, currency)}
          </Text>
        </View>
      </View>

      {/* Basis footer */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          marginTop: 12,
        }}
      >
        <Feather name="info" size={12} color={AMBER_TEXT} />
        <Text style={{ flex: 1, fontSize: 11, color: AMBER_TEXT, lineHeight: 15 }}>
          Both amounts include tax and use {currency}.
        </Text>
      </View>
    </View>
  );
};

// ─── Main component ─────────────────────────────────────────────────────────
const AmendGlobalSheet: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const clean = useSelector((s: RootState) => s.user.clean);
  const serverTimeOffset = useSelector(
    (s: RootState) => s.user.serverTimeOffset ?? 0,
  );
  const amendRequestTime = useSelector(
    (s: RootState) => s.user.amendRequestTime as string | null,
  );

  const amend = clean?.clean_amend;
  const pendingAmend = amend?.id != null && Number(amend.status) === 0;
  const visible = !!pendingAmend;

  const [timeLeft, setTimeLeft] = useState(AMEND_TIMEOUT_S);
  const [submitting, setSubmitting] = useState(false);
  const [action, setAction] = useState<'accept' | 'decline' | null>(null);
  const handledAmendIdRef = useRef<string | number | null>(null);

  const [introDone, setIntroDone] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslate = useRef(new Animated.Value(60)).current;

  useEffect(() => {
    if (!visible) {
      setIntroDone(false);
      return;
    }
    backdropOpacity.setValue(0);
    sheetTranslate.setValue(60);
    setIntroDone(false);

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(sheetTranslate, {
        toValue: 0,
        damping: 20,
        stiffness: 200,
        mass: 0.9,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setIntroDone(true);
    });
  }, [visible, backdropOpacity, sheetTranslate]);

  useEffect(() => {
    const amendId = amend?.id ?? null;
    if (!visible) {
      handledAmendIdRef.current = null;
      setSubmitting(false);
      setAction(null);
      return;
    }
    if (handledAmendIdRef.current !== amendId) {
      handledAmendIdRef.current = amendId;
      setSubmitting(false);
      setAction(null);
      setTimeLeft(AMEND_TIMEOUT_S);
      // playSound(NEW_RIDE_ALERT_SOUND);
    }
  }, [visible, amend?.id]);

  useEffect(() => {
    if (!visible || !amendRequestTime) return;
    const tick = () => {
      const now = Date.now() + (serverTimeOffset || 0);
      const start = new Date(amendRequestTime).getTime();
      const left = Math.max(0, AMEND_TIMEOUT_S * 1000 - (now - start));
      setTimeLeft(Math.ceil(left / 1000));

      if (left <= 0 && !submitting && handledAmendIdRef.current === amend?.id) {
        setSubmitting(true);
        setAction('accept');
        dispatch(
          acceptAmend({
            payload: { status: 1, notes: '' },
            callBack: () => {
              setSubmitting(false);
              dispatch(getClean());
            },
          }),
        );
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [visible, amendRequestTime, serverTimeOffset, amend?.id, submitting, dispatch]);

  const handleAccept = useCallback(() => {
    if (submitting) return;
    setSubmitting(true);
    setAction('accept');
    dispatch(
      acceptAmend({
        payload: { status: 1, notes: '' },
        callBack: () => {
          setSubmitting(false);
          dispatch(getClean());
        },
      }),
    );
  }, [dispatch, submitting]);

  const handleDecline = useCallback(() => {
    if (submitting) return;
    Alert.alert(
      t('home.amend.decline_confirm_title', { defaultValue: 'Decline the amendment?' }),
      t('home.amend.decline_confirm_body', {
        defaultValue:
          'The clean will go back to the original scope. The cleaner may need to be re-matched.',
      }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('home.amend.decline', { defaultValue: 'Decline' }),
          style: 'destructive',
          onPress: () => {
            setSubmitting(true);
            setAction('decline');
            dispatch(
              declineAmend({
                payload: { status: 2, notes: '' },
                callBack: () => {
                  setSubmitting(false);
                  dispatch(getClean());
                },
              }),
            );
          },
        },
      ],
    );
  }, [dispatch, submitting, t]);

  const activeCleaner = useMemo(() => {
    const byHelper = getActiveCleaner(clean);
    if (byHelper) return byHelper;
    const amendCleanerId =
      amend?.clean_cleaner_id ?? amend?.cleaner_id ?? amend?.user_id ?? null;
    if (!amendCleanerId) return null;
    const list = (clean?.clean_cleaners ?? []) as any[];
    return (
      list.find(
        c =>
          String(c?.id) === String(amendCleanerId) ||
          String(c?.user_id) === String(amendCleanerId) ||
          String(c?.user?.id) === String(amendCleanerId),
      ) ?? null
    );
  }, [clean, amend?.clean_cleaner_id, amend?.cleaner_id, amend?.user_id]);

  const cleanerUser = activeCleaner?.user ?? amend?.cleaner ?? null;
  const cleanerName =
    cleanerUser?.first_name ??
    t('home.amend.cleaner_fallback', { defaultValue: 'Cleaner' });
  const cleanerAvatar =
    cleanerUser?.avatar ??
    cleanerUser?.image ??
    cleanerUser?.avatar_url ??
    null;

  if (!visible) return null;

  const currency =
    amend?.country?.currency ?? clean?.country?.currency ?? 'CAD $';

  const beforeAmount = Number(clean?.amount_total ?? clean?.amount ?? 0);
  const afterAmount = Number(amend?.amount_total ?? amend?.amount ?? 0);
  const priceChanged = beforeAmount !== afterAmount;

  const roomRows = (Object.keys(ROOM_API_MAP) as string[]).map(key => {
    const apiKey = ROOM_API_MAP[key];
    const before = Number(clean?.[apiKey] ?? 0);
    const after = Number(amend?.[apiKey] ?? 0);
    return { key, label: ROOM_LABELS[key], before, after, changed: before !== after };
  });

  const extraRows = (Object.keys(EXTRA_API_MAP) as string[]).map(key => {
    const apiKey = EXTRA_API_MAP[key];
    const before = Number(clean?.extras?.[apiKey] ?? 0);
    const after = Number(amend?.extras?.[apiKey] ?? 0);
    return { key, label: EXTRA_LABELS[key], before, after, changed: before !== after };
  });

  const hasRooms = roomRows.some(r => r.after > 0 || r.before > 0);
  const hasExtras = extraRows.some(r => r.after > 0 || r.before > 0);

  const progress = timeLeft / AMEND_TIMEOUT_S;

  const content = (
    <>
      {/* Drag handle */}
      <View style={{ alignItems: 'center', paddingTop: spacing.sm }}>
        <View
          style={{
            width: 44,
            height: 4,
            borderRadius: 2,
            backgroundColor: colors.border,
          }}
        />
      </View>

      {/* Header */}
      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.sm,
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            fontSize: 22,
            fontWeight: '800',
            color: colors.textPrimary,
            textAlign: 'center',
          }}
        >
          {t('home.amend.title', { defaultValue: 'Clean Amend Request' })}
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: colors.textMuted,
            textAlign: 'center',
            marginTop: 4,
          }}
        >
          {t('home.amend.subtitle', {
            defaultValue: 'Your cleaner wants to update this clean.',
          })}
        </Text>
      </View>

      <Divider />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.lg,
          gap: spacing.md,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator
        bounces
        alwaysBounceVertical
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
      >
        {/* Cleaner + countdown */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: 14,
            backgroundColor: colors.background ?? '#F9FAFB',
            borderWidth: 1,
            borderColor: colors.divider,
          }}
        >
          <Avatar name={cleanerName} uri={cleanerAvatar} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: colors.textMuted, marginBottom: 2 }}>
              {t('home.amend.amended_by', { defaultValue: 'Amended by' })}
            </Text>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
              {cleanerName}
            </Text>
          </View>
          <CountdownRing progress={progress} seconds={timeLeft} />
        </View>

        {/* Auto-accept notice */}
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderRadius: 10,
            backgroundColor: AMBER_BG,
          }}
        >
          <Feather name="clock" size={14} color={AMBER_TEXT} style={{ marginTop: 2 }} />
          <Text style={{ flex: 1, fontSize: 12, color: AMBER_TEXT, lineHeight: 17 }}>
            {t('home.amend.auto_accept_notice', {
              defaultValue:
                'After one minute without a response, this amendment will be automatically accepted.',
            })}
          </Text>
        </View>

        {/* ── PRICE COMPARISON — the hero Morgan asked for ──────────────
            When the price changed we show the full WAS → NOW comparison.
            When it hasn't changed we still show the (single) price so the
            user never has to guess what the clean costs. */}
        {priceChanged ? (
          <PriceComparison
            before={beforeAmount}
            after={afterAmount}
            currency={currency}
            colors={colors}
            spacing={spacing}
          />
        ) : (
          <View
            style={{
              borderRadius: 14,
              backgroundColor: colors.background ?? '#F9FAFB',
              borderWidth: 1,
              borderColor: colors.divider,
              padding: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: colors.textMuted,
                  letterSpacing: 0.8,
                }}
              >
                {t('home.amend.price_unchanged', { defaultValue: 'PRICE UNCHANGED' })}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                {t('home.amend.price_includes_tax', { defaultValue: 'Tax included' })}
              </Text>
            </View>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.textPrimary }}>
              {formatMoney(afterAmount, currency)}
            </Text>
          </View>
        )}

        {/* Location / type */}
        <View style={{ gap: 10 }}>
          <View>
            <Text style={{ fontSize: 11, color: colors.textMuted, marginBottom: 2 }}>
              {t('home.amend.location_label', { defaultValue: 'Cleaning location' })}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
              {amend?.location ?? clean?.location ?? '—'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ width: '48%' }}>
              <Text style={{ fontSize: 11, color: colors.textMuted, marginBottom: 2 }}>
                {t('home.amend.type_of_cleaning', { defaultValue: 'Type of Cleaning' })}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {amend?.clean_type?.name ?? clean?.clean_type?.name ?? '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Rooms */}
        {hasRooms && (
          <>
            <Divider />
            <View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 }}>
                {t('home.amend.rooms_label', { defaultValue: 'Rooms' })}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {roomRows.map(r => (
                  <DiffRow
                    key={r.key}
                    label={t(`home.rooms.${r.key}`, { defaultValue: r.label })}
                    before={r.before}
                    after={r.after}
                    colors={colors}
                  />
                ))}
              </View>
            </View>
          </>
        )}

        {/* Extras */}
        {hasExtras && (
          <>
            <Divider />
            <View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 }}>
                {t('home.extras.title', { defaultValue: 'Extras' })}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {extraRows.map(r => (
                  <DiffRow
                    key={r.key}
                    label={t(`home.extras.${r.key}`, { defaultValue: r.label })}
                    before={r.before}
                    after={r.after}
                    colors={colors}
                  />
                ))}
              </View>
            </View>
          </>
        )}

        {/* Comment */}
        {amend?.ammendment_comment ? (
          <>
            <Divider />
            <View>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {t('home.amend.comment_label', { defaultValue: 'Cleaner note' })}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textPrimary, marginTop: 2 }}>
                {amend.ammendment_comment}
              </Text>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* Sticky actions */}
      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.sm,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
          flexDirection: 'row',
          gap: spacing.sm,
          backgroundColor: colors.surface,
        }}
      >
        <Button
          label={t('home.amend.decline', { defaultValue: 'Decline' })}
          onPress={handleDecline}
          loading={submitting && action === 'decline'}
          disabled={submitting}
          style={{
            flex: 1,
            height: 50,
            backgroundColor: RED,
            borderRadius: radius.md ?? 12,
          }}
        />
        <Button
          label={t('home.amend.accept', { defaultValue: 'Accept' })}
          onPress={handleAccept}
          loading={submitting && action === 'accept'}
          disabled={submitting}
          style={{
            flex: 1,
            height: 50,
            backgroundColor: GREEN,
            borderRadius: radius.md ?? 12,
          }}
        />
      </View>
    </>
  );

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          opacity: backdropOpacity,
          justifyContent: 'flex-end',
        }}
      >
        {introDone ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              height: '88%',
              overflow: 'hidden',
              paddingBottom: Math.max(insets.bottom, spacing.sm),
            }}
          >
            {content}
          </View>
        ) : (
          <Animated.View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              height: '88%',
              transform: [{ translateY: sheetTranslate }],
              overflow: 'hidden',
              paddingBottom: Math.max(insets.bottom, spacing.sm),
            }}
          >
            {content}
          </Animated.View>
        )}
      </Animated.View>
    </Modal>
  );
};

export default AmendGlobalSheet;