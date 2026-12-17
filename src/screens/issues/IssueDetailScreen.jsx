import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  Screen,
  Section,
  StatusBadge,
} from '../../components/common';
import ProfileDetailRow from '../profile/components/ProfileDetailRow';
import IssueSummaryCard from './components/IssueSummaryCard';
import { getIssue } from '../../services/issueService';
import { getApiError } from '../../utils/api/error';
import { formatDateTime } from '../../utils/format/date';
import { colors, spacing, typography } from '../../theme';
import { getPriorityBadge, getStatusBadge } from './utils/issueStatus';

function formatReading(value) {
  if (typeof value === 'number') {
    return value.toLocaleString();
  }

  return value == null ? null : String(value);
}

export default function IssueDetailScreen({ route, navigation }) {
  const routeReport = route.params?.report ?? null;
  const issueId = route.params?.issueId;
  const reportId = issueId ?? routeReport?.id;
  const hasInitialReport = Boolean(routeReport);
  const [report, setReport] = useState(routeReport);
  const [loading, setLoading] = useState(!routeReport);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadReport = async () => {
      if (!reportId) {
        setError('Report details are unavailable. Go back and open the report again.');
        setLoading(false);
        return;
      }

      try {
        setError('');
        setLoading(!hasInitialReport);
        const data = await getIssue(reportId);
        if (isMounted) {
          setReport(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiError(err));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadReport();
    return () => {
      isMounted = false;
    };
  }, [reportId, hasInitialReport]);

  if (loading) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  const nestedIssues = Array.isArray(report?.issues) ? report.issues : [];
  const reportedAt = report?.reportedAt ?? report?.createdAt;
  const reportedBy = report?.reporterName ?? report?.reportedByType;
  const odometerReading = formatReading(report?.odometerReading);
  const drivable = typeof report?.drivable === 'boolean'
    ? report.drivable ? 'Yes' : 'No'
    : null;
  const updatedAt = report?.updatedAt && report.updatedAt !== reportedAt
    ? formatDateTime(report.updatedAt)
    : null;

  return (
    <Screen scroll>
      <AlertBanner message={error} />

      {error && !report ? (
        <Button
          title="Go back"
          variant="secondary"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        />
      ) : null}

      {report ? (
        <>
          <IssueSummaryCard report={report} />

          <Section
            title="Report details"
            subtitle="Vehicle condition and reporter information"
            style={styles.section}
            compactHeading
          >
            {/* <ProfileDetailRow
              icon="person-outline"
              label="Reported by"
              value={reportedBy}
              compact
            /> */}
            <ProfileDetailRow
              icon="speedometer-outline"
              label="Odometer reading"
              value={odometerReading}
              compact
            />
            <ProfileDetailRow
              icon="car-outline"
              label="Vehicle drivable"
              value={drivable}
              compact
            />
            {updatedAt ? (
              <ProfileDetailRow
                icon="refresh-outline"
                label="Last updated"
                value={updatedAt}
                isLast
                compact
              />
            ) : null}
          </Section>

          <Section
            title={`Reported issues (${nestedIssues.length})`}
            subtitle="Component findings and work status"
            style={styles.section}
            compactHeading
          >
            {nestedIssues.length > 0 ? (
              <View style={styles.issueList}>
                {nestedIssues.map((item, index) => (
                  <ReportedIssueCard
                    key={item.id ?? index}
                    issue={item}
                    index={index}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon="checkmark-circle-outline"
                title="No issues listed"
                message="There are no individual issues attached to this report."
                compact
              />
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  );
}

function ReportedIssueCard({ issue, index }) {
  const statusBadge = getStatusBadge(issue?.status);
  const priorityBadge = issue?.priority ? getPriorityBadge(issue.priority) : null;
  const symptoms = Array.isArray(issue?.symptoms) ? issue.symptoms.filter(Boolean) : [];
  const observations = Array.isArray(issue?.observations)
    ? issue.observations.filter(Boolean)
    : [];
  const photos = Array.isArray(issue?.photos) ? issue.photos : [];
  const reportedAt = issue?.reportedAt ? formatDateTime(issue.reportedAt) : null;

  return (
    <Card style={styles.issueCard}>
      <View style={styles.issueHeader}>
        <View style={styles.issueHeading}>
          <Text style={styles.issueTitle}>
            {issue?.issueTypeName || `Issue ${index + 1}`}
          </Text>
          {issue?.vehicleComponentName ? (
            <Text style={styles.issueComponent}>{issue.vehicleComponentName}</Text>
          ) : null}
        </View>
        <StatusBadge
          label={statusBadge.label}
          status={statusBadge.status}
          size="compact"
        />
      </View>

      {priorityBadge ? (
        <View style={styles.priorityRow}>
          <Text style={styles.metaLabel}>Priority</Text>
          <StatusBadge
            label={priorityBadge.label}
            status={priorityBadge.status}
            size="compact"
          />
        </View>
      ) : null}

      <IssueValueList
        label="Symptoms"
        values={symptoms}
        icon="alert-circle-outline"
      />
      <IssueValueList
        label="Observations"
        values={observations}
        icon="eye-outline"
      />

      <View style={styles.issueFooter}>
        <Text style={styles.issueMeta}>
          Work order: {issue?.workOrderId ? 'Linked' : 'Not assigned'}
        </Text>
        {reportedAt ? <Text style={styles.issueMeta}>{reportedAt}</Text> : null}
      </View>
      {photos.length > 0 ? (
        <View style={styles.photoCount}>
          <Icon name="images-outline" size={16} color={colors.slate[500]} />
          <Text style={styles.issueMeta}>
            {photos.length} photo{photos.length === 1 ? '' : 's'} attached
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

function IssueValueList({ label, values, icon }) {
  if (values.length === 0) {
    return null;
  }

  return (
    <View style={styles.valueList}>
      <Text style={styles.metaLabel}>{label}</Text>
      {values.map((value, index) => (
        <View key={`${label}-${index}`} style={styles.valueRow}>
          <Icon name={icon} size={16} color={colors.slate[500]} />
          <Text style={styles.valueText}>{String(value)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    marginBottom: spacing.lg,
  },
  section: {
    marginTop: 0,
  },
  issueList: {
    gap: spacing.md,
  },
  issueCard: {
    padding: spacing.md,
    marginBottom: 0,
  },
  issueHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  issueHeading: {
    flex: 1,
  },
  issueTitle: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.slate[900],
  },
  issueComponent: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: 2,
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  metaLabel: {
    ...typography.caption,
    color: colors.slate[500],
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  valueList: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  valueText: {
    ...typography.bodySmall,
    color: colors.slate[700],
    flex: 1,
  },
  issueFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.slate[200],
  },
  issueMeta: {
    ...typography.caption,
    color: colors.slate[500],
  },
  photoCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
