import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { Card, StatusBadge } from '../../../components/common';
import { colors, spacing } from '../../../theme';
import { formatDateTime } from '../../../utils/format/date';
import {
  formatInspectionScore,
  getInspectionCounts,
  getInspectionOutcomeBadge,
  getInspectionRegistrationNumber,
} from '../utils/inspectionStatus';

export default function InspectionSummaryCard({ inspection }) {
  const { passedCount, failedCount, totalCount } = getInspectionCounts(inspection);
  const hasFailures = failedCount > 0;
  const outcome = getInspectionOutcomeBadge(inspection);
  const scoreLabel = formatInspectionScore(inspection.score);
  const registrationNumber = getInspectionRegistrationNumber(inspection);

  return (
    <Card comfortable style={styles.card}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>Inspection</Text>
          <StatusBadge label={outcome.label} status={outcome.status} size="compact" />
        </View>
        <Text style={styles.title}>{inspection.templateName}</Text>
      </View>

      <View style={styles.platePanel}>
        <Text style={styles.panelLabel}>Vehicle</Text>
        <Text style={styles.plateNumber}>{inspection.vehicleName}</Text>
        <Text style={styles.registrationNumber}>
          {registrationNumber || 'Not provided'}
        </Text>
      </View>

      <View style={styles.completedRow}>
        <Text style={styles.completedLabel}>Inspected</Text>
        <Text style={styles.completedValue}>
          {formatDateTime(inspection.inspectionDate)}
        </Text>
      </View>

      {scoreLabel ? (
        <View style={styles.scoreRow}>
          <Text style={styles.scoreLabel}>Score</Text>
          <Text style={styles.scoreValue}>{scoreLabel}</Text>
        </View>
      ) : null}

      <View style={styles.statsBlock}>
        <Text style={styles.statsLabel}>Results</Text>
        <View style={styles.badgeRow}>
          {passedCount > 0 ? (
            <StatusBadge label={`${passedCount} passed`} status="active" size="compact" />
          ) : null}
          <StatusBadge
            label={`${failedCount} failed`}
            status={hasFailures ? 'pending' : 'inactive'}
            size="compact"
          />
          {totalCount > 0 ? (
            <StatusBadge label={`${totalCount} total`} status="inactive" size="compact" />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  header: {
    marginBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  eyebrow: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: colors.primary[800],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    color: colors.slate[900],
  },
  platePanel: {
    backgroundColor: colors.primary[50],
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary[100],
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  panelLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: colors.primary[800],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  plateNumber: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    color: colors.slate[900],
  },
  registrationNumber: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.slate[700],
    marginTop: 2,
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.slate[100],
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.slate[200],
  },
  completedLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.slate[600],
    flexShrink: 0,
  },
  completedValue: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.slate[900],
    textAlign: 'right',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.primary[50],
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary[100],
  },
  scoreLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.primary[800],
  },
  scoreValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: colors.slate[900],
  },
  statsBlock: {
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.slate[200],
  },
  statsLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: colors.slate[600],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});