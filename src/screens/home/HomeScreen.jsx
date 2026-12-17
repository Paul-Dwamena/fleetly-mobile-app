import React, { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AlertBanner,
  Button,
  CompanyLogo,
  LoadingSpinner,
  Screen,
  Section,
  StatusBadge,
} from '../../components/common';
import StatCard from './components/StatCard';
import AssignedVehicleCard from './components/AssignedVehicleCard';
import QuickActionCard from './components/QuickActionCard';
import { getDriverOverview } from '../../services/driverService';
import { getApiError } from '../../utils/api/error';
import { getGreeting } from '../../utils/format/greeting';
import { colors, spacing, typography, shadows, surfaces } from '../../theme';
import { formatDate } from '../../utils/format/date';

function getTripStatus(status) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'completed') {
    return { label: 'Completed', status: 'active' };
  }

  if (normalized === 'cancelled' || normalized === 'failed') {
    return { label: normalized, status: 'danger' };
  }

  if (normalized === 'in_progress') {
    return { label: 'In progress', status: 'review' };
  }

  return {
    label: status
      ? String(status).replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
      : 'Unknown',
    status: 'pending',
  };
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const authUser = useSelector((state) => state.auth.user);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [recentTripsVisible, setRecentTripsVisible] = useState(false);

  const loadOverview = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');
      const data = await getDriverOverview();
     
      setOverview(data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadOverview();
    }, []),
  );


  if (loading && !overview) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  const vehicle = overview?.currentAsset ?? null;
  const primaryAssignment = overview?.primaryAssignment;
  const otherAssignments = Array.isArray(overview?.otherAssignments)
    ? overview.otherAssignments
    : [];
  const recentTrips = Array.isArray(overview?.recentTrips) ? overview.recentTrips : [];
  const driverName = [authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ')
    || overview?.email?.split('@')[0]
    || 'Driver';

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadOverview(true)}
          colors={[colors.primary[600]]}
          tintColor={colors.primary[600]}
        />
      }
    >
      <View style={styles.headerBlock}>
        <View style={styles.headerGlowPrimary} />
        <View style={styles.headerGlowSecondary} />

        <View style={styles.headerRow}>
          <CompanyLogo
            variant="hero"
            size={68}
            companyName={driverName}
          />
          <View style={styles.headerText}>
            {overview?.location ? (
              <Text style={styles.companyLabel} numberOfLines={1}>
                {overview.location}
              </Text>
            ) : null}
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.driverName} numberOfLines={2}>
              {driverName}
            </Text>
          </View>
        </View>
      </View>

      <AlertBanner message={error} />

      {error ? (
        <Button
          title="Try again"
          variant="secondary"
          onPress={() => loadOverview()}
          style={styles.retryButton}
        />
      ) : null}

      <AssignedVehicleCard
        vehicle={vehicle}
        primaryAssignment={primaryAssignment}
        otherAssignments={otherAssignments}
      />

      <Section
        title="Your summary"
        subtitle="Your driving performance"
        contentFlush
        compactHeading
      >
        <View style={styles.statsGrid}>
          <StatCard
            variant="cell"
            index={0}
            title="Safety score"
            value={String(overview?.safetyScore ?? 0)}
            icon="shield-checkmark-outline"
          />
          <StatCard
            variant="cell"
            index={1}
            title="Incidents"
            value={String(overview?.incidents ?? 0)}
            icon="warning-outline"
            iconColor={colors.warning[700]}
          />
          <StatCard
            variant="cell"
            index={2}
            title="Safety rating"
            value={overview?.safetyRating ?? '—'}
            icon="ribbon-outline"
          />
          <StatCard
            variant="cell"
            index={3}
            title="Percentile"
            value={overview?.percentile ?? '—'}
            icon="trending-up-outline"
          />
        </View>
      </Section>

      <Section
        title="Quick actions"
        subtitle="Common tasks you can do right now"
        contentStyle={{backgroundColor: colors.primary[50]}}
        contentFlush
        compactHeading
      >
        <View style={styles.quickActionsGrid}>
          <QuickActionCard
            title="Start inspection"
            description="Complete your daily vehicle check before you drive."
            icon="clipboard-outline"
            style={styles.quickActionCell}
            onPress={() =>
              navigation.navigate('Inspection', {
                screen: 'InspectionList',
              })
            }
          />
          <QuickActionCard
            title="Recent trips"
            description="Review your latest routes, dates, and trip status."
            icon="time-outline"
            style={styles.quickActionCell}
            onPress={() => setRecentTripsVisible(true)}
          />
          <QuickActionCard
            title="Report an issue"
            description="Tell your fleet manager about a problem with your vehicle."
            icon="warning-outline"
            iconColor={colors.warning[700]}
            accentColor={colors.warning[700]}
            style={styles.quickActionCell}
            onPress={() =>
              navigation.navigate('Issues', { screen: 'IssueList' })
            }
          />
          <QuickActionCard
            title="Request a vehicle"
            description="Need a replacement while yours is unavailable?"
            icon="car-outline"
            style={styles.quickActionCell}
            onPress={() =>
              navigation.navigate('VehicleRequests', { screen: 'VehicleRequestList' })
            }
          />
          <QuickActionCard
            title="Report accident"
            description="Notify your fleet manager about a vehicle incident."
            icon="car-sport-outline"
            iconColor={colors.danger[700]}
            accentColor={colors.danger[700]}
            style={styles.quickActionCell}
            onPress={() =>
              navigation.navigate('Accidents', { screen: 'AccidentList' })
            }
          />
          <QuickActionCard
            title="Complete training"
            description="Finish assigned courses to stay compliant with fleet requirements."
            icon="school-outline"
            style={styles.quickActionCell}
            onPress={() =>
              navigation.navigate('Training', { screen: 'TrainingList' })
            }
          />
        </View>
      </Section>

      <RecentTripsModal
        visible={recentTripsVisible}
        trips={recentTrips}
        onClose={() => setRecentTripsVisible(false)}
      />
    </Screen>
  );
}

function RecentTripsModal({ visible, trips, onClose }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.tripsOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close recent trips"
          onPress={onClose}
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.tripsSheet}>
          <View style={styles.tripsHeader}>
            <Text style={styles.tripsTitle}>Recent trips</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={styles.tripsCloseButton}
            >
              <Text style={styles.tripsCloseText}>Close</Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.tripsScroll}
            contentContainerStyle={styles.tripsContent}
            showsVerticalScrollIndicator={false}
          >
            {trips.length > 0 ? trips.map((trip, index) => {
              const routeParts = String(trip?.route || '').split(/\s+->\s+/);
              const tripStatus = getTripStatus(trip?.status);
              const distance = Number(trip?.distance);

              return (
                <View key={trip?.id ?? index} style={styles.tripItem}>
                  <View style={styles.tripLocations}>
                    <View style={styles.tripLocationRow}>
                      <Icon name="navigate-circle-outline" size={20} color={colors.primary[700]} />
                      <Text style={styles.tripLocationText}>
                        {routeParts[0] || 'Starting location unavailable'}
                      </Text>
                    </View>
                    {routeParts[1] ? (
                      <View style={styles.tripLocationRow}>
                        <Icon name="location-outline" size={20} color={colors.slate[500]} />
                        <Text style={styles.tripLocationText}>{routeParts[1]}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.tripMeta}>
                    <View style={styles.tripMetaText}>
                      <Text style={styles.tripDate}>{formatDate(trip?.date) || 'Date unavailable'}</Text>
                      {trip?.distance != null && Number.isFinite(distance) ? (
                        <Text style={styles.tripDistance}>
                          Distance: {distance.toLocaleString()}
                        </Text>
                      ) : null}
                    </View>
                    <StatusBadge
                      label={tripStatus.label}
                      status={tripStatus.status}
                      size="compact"
                    />
                  </View>
                </View>
              );
            }) : (
              <View style={styles.noTrips}>
                <Icon name="time-outline" size={30} color={colors.slate[400]} />
                <Text style={styles.noTripsTitle}>No recent trips</Text>
                <Text style={styles.noTripsText}>
                  Your completed and in-progress trips will appear here.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    marginHorizontal: -spacing.xl,
    marginTop: -spacing.xl,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.primary[600],
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    ...shadows.md,
  },
  headerGlowPrimary: {
    position: 'absolute',
    top: -48,
    right: -36,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  headerGlowSecondary: {
    position: 'absolute',
    bottom: -32,
    left: -24,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  companyLabel: {
    ...typography.caption,
    color: colors.primary[100],
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
  },
  greeting: {
    ...typography.body,
    color: 'rgba(255,255,255,0.88)',
    fontWeight: '500',
  },
  driverName: {
    fontSize: 26,
    lineHeight: 32,
    color: colors.white,
    marginTop: spacing.xs,
    fontWeight: '800',
  },
  retryButton: {
    marginBottom: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    padding: spacing.xs,
    marginBottom: spacing.lg,
  },
  quickActionCell: {
    width: '48%',
  },
  tripsOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  tripsSheet: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: surfaces.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
  },
  tripsHeader: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100],
  },
  tripsTitle: {
    ...typography.h3,
    color: colors.slate[900],
  },
  tripsCloseButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  tripsCloseText: {
    ...typography.label,
    color: colors.primary[700],
  },
  tripsScroll: {
    flexGrow: 0,
  },
  tripsContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  tripItem: {
    backgroundColor: surfaces.inset,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.md,
  },
  tripLocations: {
    gap: spacing.sm,
  },
  tripLocationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tripLocationText: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  tripMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tripMetaText: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  tripDate: {
    ...typography.caption,
    color: colors.slate[600],
  },
  tripDistance: {
    ...typography.caption,
    color: colors.slate[600],
    fontWeight: '700',
  },
  noTrips: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  noTripsTitle: {
    ...typography.h3,
    color: colors.slate[800],
  },
  noTripsText: {
    ...typography.bodySmall,
    color: colors.slate[600],
    textAlign: 'center',
  },
});
