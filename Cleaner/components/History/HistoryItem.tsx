// Cleaner/components/History/HistoryItem.jsx
import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import DetailsItem from './DetailsItem';
import timeformatter, { calcTime } from '../../utils/timeformatter';
import {
  getCleanerAmountEarned,
  CLEANER_PAYOUT_ELIGIBLE_STATUSES,
} from '../../utils/cleanerEarnings';

const COMPLETED = [7, 10];
const CANCELLED = [5, 6, 9, 12];

// ── Theme palette ─────────────────────────────────────────────────────
const usePalette = () => {
  const { theme } = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceSubtle: c.surfaceSubtle ?? (isDark ? '#131525' : '#FAFAFB'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E9E9ED'),
    divider: c.divider ?? (isDark ? '#232739' : '#ECECF1'),
    textPrimary: c.textPrimary ?? c.text ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#55555E'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#92929A'),
    textOverline: isDark ? '#7E8299' : '#888888',
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    success: c.success ?? '#0CBC87',
    successSoft: c.successSoft ?? (isDark ? '#0E3A2F' : '#DDF5EC'),
    danger: c.danger ?? '#D6293E',
    dangerSoft: c.dangerSoft ?? (isDark ? '#3D1620' : '#FBE5E8'),
    star: '#F5B82E',
    infoIconBg: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F3F3F5'),
  };
};

const HistoryItem = ({ clean, type }) => {
  const { t } = useTranslation();
  const palette = usePalette();

  const item = clean?.clean || {};
  const { user } = useSelector((s) => s.user);
  const navigation = useNavigation();

  const [showAmendments, setShowAmendments] = useState(false);

  const amendments = useMemo(() => {
    if (Array.isArray(item?.clean_amends)) return item.clean_amends;
    return item?.clean_amend ? [item.clean_amend] : [];
  }, [item]);

  const amendmentsCount = amendments.length || item?.amend_count || 0;

  const acceptedAmendments = amendments
    .filter((a) => a?.status === 1)
    .sort((a, b) => {
      const aTime = new Date(a?.updated_at || a?.created_at || 0).getTime();
      const bTime = new Date(b?.updated_at || b?.created_at || 0).getTime();
      return aTime - bTime;
    });

  const latestAcceptedAmendment =
    acceptedAmendments[acceptedAmendments.length - 1];

  const requestDetails = latestAcceptedAmendment || item;

  const cleanerAmount = latestAcceptedAmendment
    ? Number.isFinite(Number(item?.cleaner_amount))
      ? item.cleaner_amount
      : latestAcceptedAmendment?.potential_cleaner_amount
    : item?.original_cleaner_amount;

  const requestPrice =
    requestDetails === item
      ? item?.original_cleaner_amount
      : requestDetails?.potential_cleaner_amount;

  const amountEarned = getCleanerAmountEarned(
    clean?.status,
    item?.amount_earned,
  );

  const showTip =
    CLEANER_PAYOUT_ELIGIBLE_STATUSES.includes(clean?.status) &&
    clean?.tip_amount != null;

  const currency = user?.site_country?.currency || '';

  const formatMoney = (amount) => {
    const value = Number(amount);
    return `${currency} ${
      Number.isFinite(value) ? value.toFixed(2) : '0.00'
    }`;
  };

  const statusLabel = (status) => {
    const labels = {
      0: 'status_pending',
      1: 'status_active',
      2: 'status_rejected',
      3: 'status_arrived',
      4: 'status_started',
      5: 'status_cancelled',
      6: 'status_cancelled',
      7: 'status_ended',
      8: 'status_ignored',
      9: 'status_user_cancelled',
      10: 'status_ended',
      11: 'status_amended',
      12: 'status_cancelled',
    };
    return t(`history.${labels[status] || 'status_unknown'}`);
  };

  const getStatusStyle = (status) => {
    if (COMPLETED.includes(status)) {
      return {
        background: palette.successSoft,
        foreground: palette.success,
        icon: 'check-circle',
      };
    }
    if (CANCELLED.includes(status)) {
      return {
        background: palette.dangerSoft,
        foreground: palette.danger,
        icon: 'x-circle',
      };
    }
    if ([2, 8].includes(status)) {
      return {
        background: palette.surfaceMuted,
        foreground: palette.textSecondary,
        icon: 'minus-circle',
      };
    }
    return {
      background: palette.surfaceTint,
      foreground: palette.primary,
      icon: 'clock',
    };
  };

  const status = getStatusStyle(clean?.status);

  const calculateDuration = () => {
    const startTime = clean?.status_time?.t4;

    if (startTime) {
      const endTime = clean?.status_time?.t7
        ? new Date(clean.status_time.t7)
        : new Date(item?.updated_at);

      const diff = Math.max(
        0,
        endTime.getTime() - new Date(startTime).getTime(),
      );
      const seconds = Math.floor(diff / 1000);
      if (seconds < 60) return `${seconds}s`;
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes} min`;
      return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    }

    return calcTime(
      requestDetails === item ? item?.duration : requestDetails?.duration,
    );
  };

  const actualDuration = Boolean(clean?.status_time?.t4);

  const cancellationStage = (() => {
    if (![5, 6, 9].includes(item?.status)) return null;
    const times = clean?.status_time;
    if (times?.t4) return t('history.stage_during_cleaning');
    if (times?.t3) return t('history.stage_after_arrival');
    if (times?.t1) return t('history.stage_after_matching');
    return null;
  })();

  const cancelledBy =
    item?.cancelled_by === 'user'
      ? t('history.cancelled_by_user')
      : item?.cancelled_by === 'cleaner'
      ? t('history.cancelled_by_cleaner')
      : null;

  const getTimeCleaning = () => {
    const times = clean?.status_time;
    if (!times?.t4) return null;

    const start = new Date(times.t4);
    const end = new Date(times.t5 || item?.updated_at);

    const seconds = Math.max(
      0,
      Math.floor((end.getTime() - start.getTime()) / 1000),
    );
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  const handleDisplayImages = (currentIndex) => {
    const images = item?.images_link?.map((uri) => ({ uri })) || [];
    navigation.navigate('viewimages', {
      images,
      type: 1,
      startIndex: currentIndex,
    });
  };

  const renderAmendmentCard = (amendment, index) => {
    const amendmentStatus = amendment?.status;

    const meta =
      amendmentStatus === 1
        ? {
            label: t('history.amend_status_accepted'),
            color: palette.success,
            background: palette.successSoft,
          }
        : amendmentStatus === 2
        ? {
            label: t('history.amend_status_declined'),
            color: palette.danger,
            background: palette.dangerSoft,
          }
        : {
            label: t('history.amend_status_pending'),
            color: palette.textSecondary,
            background: palette.surfaceMuted,
          };

    return (
      <View
        key={amendment?.id || index}
        style={[
          styles.amendmentCard,
          {
            borderColor: palette.divider,
            backgroundColor: palette.surfaceSubtle,
          },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Text
            style={[styles.sectionTitle, { color: palette.textPrimary }]}
          >
            {t('history.amend_number')} {index + 1}
          </Text>

          <View
            style={[styles.statusBadge, { backgroundColor: meta.background }]}
          >
            <Text style={[styles.badgeText, { color: meta.color }]}>
              {meta.label}
            </Text>
          </View>
        </View>

        <View style={styles.detailsItemInner}>
          <DetailsItem
            title={t('history.created')}
            value={timeformatter(amendment?.created_at)}
          />
          <DetailsItem
            title={t('history.updated')}
            value={timeformatter(amendment?.updated_at)}
          />
        </View>

        <View style={styles.detailsItemInner}>
          <DetailsItem
            title={t('history.duration')}
            value={calcTime(amendment?.duration)}
          />
          <DetailsItem
            title={t('history.price')}
            value={formatMoney(amendment?.potential_cleaner_amount)}
          />
        </View>

        {[
          ['bedrooms', 'washrooms'],
          ['kitchens', 'other_rooms'],
          ['living_family_rooms', 'dinning_rooms'],
          ['laundry_rooms', 'office_den_rooms'],
        ].map(([first, second]) => (
          <View key={first} style={styles.detailsItemInner}>
            <DetailsItem
              title={t(`history.${first}`)}
              value={amendment?.[first]}
            />
            <DetailsItem
              title={t(`history.${second}`)}
              value={
                second === 'other_rooms'
                  ? amendment?.otherrooms
                  : amendment?.[second]
              }
            />
          </View>
        ))}

        <View style={styles.detailsItemInner}>
          <DetailsItem
            title={t('history.extras_fridge')}
            value={amendment?.extras?.refridgerator}
          />
          <DetailsItem
            title={t('history.extras_stove')}
            value={amendment?.extras?.stove}
          />
        </View>

        <View style={styles.detailsItemInner}>
          <DetailsItem
            title={t('history.extras_dishwasher')}
            value={amendment?.extras?.dish_washer}
          />
          <DetailsItem
            title={t('history.extras_microwave')}
            value={amendment?.extras?.microwave}
          />
        </View>

        {amendment?.ammendment_comment ? (
          <View
            style={[
              styles.commentBox,
              { backgroundColor: palette.surfaceMuted },
            ]}
          >
            <Text
              style={[styles.detailLabel, { color: palette.textMuted }]}
            >
              {t('history.comment')}
            </Text>
            <Text
              style={[styles.commentText, { color: palette.textSecondary }]}
            >
              {amendment.ammendment_comment}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  const DetailSection = ({ title, children, icon }) => (
    <View
      style={[
        styles.section,
        {
          backgroundColor: palette.surface,
          borderColor: palette.divider,
        },
      ]}
    >
      <View style={styles.sectionHeading}>
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={17}
            color={palette.primary}
          />
        ) : null}
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          {title}
        </Text>
      </View>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  const detailsRows = [
    ['bedrooms', 'washrooms'],
    ['kitchens', 'otherrooms'],
    ['living_family_rooms', 'dinningrooms'],
    ['laundry_rooms', 'officerooms'],
  ];

  const DetailGrid = ({ data, rows }) => (
    <View style={styles.detailGrid}>
      {rows.map(([first, second]) => (
        <View key={first} style={styles.detailsItemInner}>
          <DetailsItem title={t(`history.${first}`)} value={data?.[first]} />
          <DetailsItem
            title={t(
              `history.${
                second === 'otherrooms'
                  ? 'other_rooms'
                  : second === 'livingrooms'
                  ? 'living_family_rooms'
                  : second === 'dinningrooms'
                  ? 'dinning_rooms'
                  : second === 'laundryrooms'
                  ? 'laundry_rooms'
                  : second === 'officerooms'
                  ? 'office_den_rooms'
                  : 'washrooms'
              }`,
            )}
            value={data?.[second]}
          />
        </View>
      ))}
    </View>
  );

  const images = item?.images_link || [];

  return (
    <View style={styles.wrapper}>
      {/* MAIN BOOKING CARD */}
      <Pressable
        disabled={!!type}
        onPress={() => navigation.navigate('historydetails', { data: clean })}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.divider,
            opacity: pressed && !type ? 0.92 : 1,
          },
        ]}
      >
        {/* Location and status */}
        <View style={styles.cardHeader}>
          <View style={styles.locationContainer}>
            <View
              style={[
                styles.locationIcon,
                { backgroundColor: palette.surfaceTint },
              ]}
            >
              <Feather name="map-pin" size={17} color={palette.primary} />
            </View>

            <View style={styles.locationText}>
              {type === 2 ? (
                <Text style={[styles.overline, { color: palette.textOverline }]}>
                  {item.clean_amend?.status === 1
                    ? t('history.final_request_details')
                    : t('history.request_details_suffix')}
                </Text>
              ) : null}

              <Text
                numberOfLines={type ? undefined : 2}
                style={[styles.location, { color: palette.textPrimary }]}
              >
                {requestDetails?.location || 'Location unavailable'}
              </Text>
            </View>
          </View>

          {!type ? (
            <MaterialCommunityIcons
              name="chevron-right"
              size={23}
              color={palette.textMuted}
            />
          ) : null}
        </View>

        {/* Status */}
        <View style={styles.badgeRow}>
          <View
            style={[styles.statusBadge, { backgroundColor: status.background }]}
          >
            <Feather name={status.icon} size={12} color={status.foreground} />
            <Text style={[styles.badgeText, { color: status.foreground }]}>
              {statusLabel(clean?.status)}
            </Text>
          </View>

          {showTip ? (
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: palette.successSoft },
              ]}
            >
              <Feather name="gift" size={12} color={palette.success} />
              <Text style={[styles.badgeText, { color: palette.success }]}>
                {t('history.tip')} +{formatMoney(clean.tip_amount)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Earnings highlight */}
        <View
          style={[
            styles.earningsBox,
            { backgroundColor: palette.surfaceTint },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.earningsLabel,
                { color: palette.textSecondary },
              ]}
            >
              {t('history.amount_earned')}
            </Text>
            <Text
              style={[styles.earningsAmount, { color: palette.primary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatMoney(amountEarned)}
            </Text>
          </View>

          <View
            style={[styles.earningsIcon, { backgroundColor: palette.surface }]}
          >
            <MaterialCommunityIcons
              name="wallet-outline"
              size={21}
              color={palette.primary}
            />
          </View>
        </View>

        {/* Booking information */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCell}>
            <View
              style={[
                styles.infoIcon,
                { backgroundColor: palette.infoIconBg },
              ]}
            >
              <Feather name="repeat" size={14} color={palette.textMuted} />
            </View>
            <View style={styles.infoText}>
              <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                {t('history.occurrence')}
              </Text>
              <Text
                style={[styles.infoValue, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {item?.occrence
                  ? t('history.re_occurring')
                  : t('history.once')}
              </Text>
            </View>
          </View>

          <View style={styles.infoCell}>
            <View
              style={[
                styles.infoIcon,
                { backgroundColor: palette.infoIconBg },
              ]}
            >
              <Feather name="clock" size={14} color={palette.textMuted} />
            </View>
            <View style={styles.infoText}>
              <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                {actualDuration
                  ? t('history.actual_time')
                  : t('history.est_duration')}
              </Text>
              <Text
                style={[styles.infoValue, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {calculateDuration()}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[styles.divider, { backgroundColor: palette.divider }]}
        />

        <View style={styles.cardFooter}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
              {t('history.amount')}
            </Text>
            <Text style={[styles.footerValue, { color: palette.textPrimary }]}>
              {formatMoney(type === 2 ? requestPrice : cleanerAmount)}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
              {t('history.creation_date')}
            </Text>
            <Text
              style={[styles.footerValue, { color: palette.textPrimary }]}
              numberOfLines={1}
            >
              {timeformatter(item?.created_at)}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* ADDITIONAL DETAILS */}
      {type === 2 ? (
        <>
          <DetailSection title={t('history.type_of_cleaning')} icon="broom">
            <View style={styles.detailsItemInner}>
              <DetailsItem
                title={t('history.type_of_cleaning')}
                value={requestDetails?.clean_type?.name}
              />
              <DetailsItem title={t('history.cleaners')} value={item?.cleaners} />
            </View>
            <DetailGrid data={requestDetails} rows={detailsRows} />
          </DetailSection>

          <DetailSection
            title={t('history.extras_fridge')}
            icon="home-outline"
          >
            <View style={styles.detailsItemInner}>
              <DetailsItem
                title={t('history.extras_fridge')}
                value={requestDetails?.extras?.refridgerator}
              />
              <DetailsItem
                title={t('history.extras_stove')}
                value={requestDetails?.extras?.stove}
              />
            </View>
            <View style={styles.detailsItemInner}>
              <DetailsItem
                title={t('history.extras_dishwasher')}
                value={requestDetails?.extras?.dish_washer}
              />
              <DetailsItem
                title={t('history.extras_microwave')}
                value={requestDetails?.extras?.microwave}
              />
            </View>
            <View style={styles.detailsItemInner}>
              <DetailsItem
                title={t('history.notes')}
                value={requestDetails?.notes}
              />
            </View>
          </DetailSection>

          {/* Cancellation */}
          {cancellationStage && cancelledBy ? (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: palette.dangerSoft,
                  borderColor: palette.dangerSoft,
                },
              ]}
            >
              <View style={styles.sectionHeading}>
                <Feather
                  name="alert-circle"
                  size={17}
                  color={palette.danger}
                />
                <Text
                  style={[styles.sectionTitle, { color: palette.danger }]}
                >
                  {t('history.cancellation_stage')}
                </Text>
              </View>

              <View style={styles.detailsItemInner}>
                <DetailsItem
                  title={t('history.cancelled_by')}
                  value={cancelledBy}
                />
                <DetailsItem
                  title={t('history.cancellation_stage')}
                  value={cancellationStage}
                />
              </View>

              {getTimeCleaning() ? (
                <View style={styles.detailsItemInner}>
                  <DetailsItem
                    title={t('history.time_cleaning')}
                    value={getTimeCleaning()}
                  />
                  <View style={{ flex: 1 }} />
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Amendments */}
          {amendmentsCount > 0 ? (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.divider,
                },
              ]}
            >
              <Pressable
                onPress={() => setShowAmendments((value) => !value)}
                style={styles.sectionHeader}
              >
                <View style={styles.sectionHeading}>
                  <MaterialCommunityIcons
                    name="file-document-edit-outline"
                    size={18}
                    color={palette.primary}
                  />
                  <Text
                    style={[styles.sectionTitle, { color: palette.textPrimary }]}
                  >
                    {t('history.amendments_heading')}
                  </Text>
                  <View
                    style={[
                      styles.countBadge,
                      { backgroundColor: palette.surfaceTint },
                    ]}
                  >
                    <Text
                      style={{
                        color: palette.primary,
                        fontSize: 11,
                        fontWeight: '500',
                      }}
                    >
                      {amendmentsCount}
                    </Text>
                  </View>
                </View>
                <Feather
                  name={showAmendments ? 'chevron-up' : 'chevron-down'}
                  size={19}
                  color={palette.textMuted}
                />
              </Pressable>

              {showAmendments ? (
                <View style={{ gap: 12, marginTop: 16 }}>
                  {amendments
                    .slice()
                    .sort((a, b) => {
                      const aTime = new Date(
                        a?.created_at || a?.updated_at || 0,
                      ).getTime();
                      const bTime = new Date(
                        b?.created_at || b?.updated_at || 0,
                      ).getTime();
                      return aTime - bTime;
                    })
                    .map(renderAmendmentCard)}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Property images */}
          <DetailSection
            title={t('history.property_images')}
            icon="image-multiple-outline"
          >
            {images.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }}
              >
                {images.map((uri, index) => (
                  <Pressable
                    key={`${uri}-${index}`}
                    onPress={() => handleDisplayImages(index)}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.8 : 1,
                    })}
                  >
                    <Image
                      source={{ uri }}
                      style={styles.propertyImage}
                      resizeMode="cover"
                    />
                    <View
                      style={[
                        styles.imageOverlay,
                        { backgroundColor: 'rgba(0,0,0,0.55)' },
                      ]}
                    >
                      <Feather
                        name="maximize-2"
                        size={14}
                        color={palette.textInverse}
                      />
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                {t('history.no_images')}
              </Text>
            )}
          </DetailSection>

          {/* Review */}
          <DetailSection title={t('history.reviews')} icon="star-outline">
            {clean?.review?.rating ? (
              <>
                <View style={styles.reviewHeader}>
                  <Text
                    style={[
                      styles.ratingNumber,
                      { color: palette.textPrimary },
                    ]}
                  >
                    {clean.review.rating}.0
                  </Text>
                  <View>
                    <View style={styles.stars}>
                      {[1, 2, 3, 4, 5].map((number) => (
                        <Feather
                          key={number}
                          name="star"
                          size={16}
                          color={
                            number <= clean.review.rating
                              ? palette.star
                              : palette.border
                          }
                          fill={
                            number <= clean.review.rating
                              ? palette.star
                              : 'transparent'
                          }
                        />
                      ))}
                    </View>
                    <Text
                      style={[styles.detailLabel, { color: palette.textMuted }]}
                    >
                      {t('history.reviews')}
                    </Text>
                  </View>
                </View>

                {clean.review.comments ? (
                  <View
                    style={[
                      styles.commentBox,
                      { backgroundColor: palette.surfaceMuted },
                    ]}
                  >
                    <Text
                      style={[
                        styles.commentText,
                        { color: palette.textSecondary },
                      ]}
                    >
                      {clean.review.comments}
                    </Text>
                  </View>
                ) : null}

                <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                  {clean.review.reviewer?.first_name}
                </Text>
                <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                  {clean.review.created_at}
                </Text>
              </>
            ) : (
              <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                {t('history.no_review')}
              </Text>
            )}
          </DetailSection>
        </>
      ) : null}
    </View>
  );
};

export default HistoryItem;

const styles = StyleSheet.create({
  wrapper: { width: '100%', marginBottom: 14 },

  card: {
    width: '100%',
    padding: 16,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  locationContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  locationText: { flex: 1, gap: 4 },

  location: { fontSize: 14, fontWeight: '500', lineHeight: 20 },

  overline: { fontSize: 10, fontWeight: '500' },

  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
    marginTop: 15,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },

  badgeText: { fontSize: 10, fontWeight: '500' },

  earningsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    marginTop: 17,
  },

  earningsLabel: { fontSize: 11, fontWeight: '400', marginBottom: 5 },

  earningsAmount: {
    fontSize: 21,
    fontWeight: '600',
    letterSpacing: -0.5,
  },

  earningsIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 17,
    marginBottom: 16,
    gap: 12,
  },

  infoCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
  },

  infoIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoText: { flex: 1, gap: 3 },

  detailLabel: { fontSize: 10, fontWeight: '400', lineHeight: 15 },

  infoValue: { fontSize: 12, fontWeight: '500' },

  divider: { height: StyleSheet.hairlineWidth, width: '100%' },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
  },

  footerValue: { fontSize: 11, fontWeight: '500', marginTop: 4 },

  section: {
    padding: 16,
    marginTop: 12,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 },

  sectionTitle: { fontSize: 13, fontWeight: '500' },

  sectionContent: { marginTop: 15, gap: 13 },

  detailGrid: { gap: 13 },

  detailsItemInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 13,
  },

  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
  },

  amendmentCard: {
    padding: 13,
    borderWidth: 1,
    borderRadius: 12,
  },

  commentBox: {
    padding: 12,
    marginTop: 10,
    borderRadius: 10,
    gap: 5,
  },

  commentText: { fontSize: 12, lineHeight: 19, fontWeight: '400' },

  propertyImage: { width: 112, height: 88, borderRadius: 11 },

  imageOverlay: {
    position: 'absolute',
    right: 7,
    bottom: 7,
    width: 25,
    height: 25,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },

  ratingNumber: { fontSize: 32, fontWeight: '500', letterSpacing: -1 },

  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 5,
  },
});