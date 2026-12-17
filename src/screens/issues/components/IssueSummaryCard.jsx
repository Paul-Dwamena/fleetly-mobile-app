import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { Card, StatusBadge } from '../../../components/common';
import { colors, spacing } from '../../../theme';
import { formatDateTime } from '../../../utils/format/date';
import {
  getStatusBadge,
  getStatusBannerStyle,
  getStatusMessage,
} from '../utils/issueStatus';

export default function IssueSummaryCard({ report }) {
  const statusBadge = report?.status ? getStatusBadge(report.status) : null;
  const reportedLabel = report?.reportedAt || report?.createdAt
    ? formatDateTime(report.reportedAt ?? report.createdAt)
    : null;
  const statusMessage = getStatusMessage(report?.status);
  const bannerStyle = getStatusBannerStyle(report?.status);
  const vehicleName = [report?.vehicleMake, report?.vehicleModel]
    .filter(Boolean)
    .join(' ') || report?.vehicleName;

  return (
    <Card comfortable style={styles.card}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>Issue report</Text>
          {statusBadge ? (
            <StatusBadge
              label={statusBadge.label}
              status={statusBadge.status}
              size="compact"
            />
          ) : null}
        </View>
        <Text style={styles.title}>Vehicle condition report</Text>
      </View>

      <View style={styles.vehiclePanel}>
        {/* <Text style={styles.panelLabel}>Vehicle</Text> */}
        {vehicleName ? <Text style={styles.vehicleName}>{vehicleName}</Text> : null}
        <Text style={styles.registrationNumber}>
          {report?.vehicleRegistrationNumber || 'Registration not provided'}
        </Text>
      </View>

      {reportedLabel ? (
        <View style={styles.reportedRow}>
          <Text style={styles.reportedLabel}>Reported</Text>
          <Text style={styles.reportedValue}>{reportedLabel}</Text>
        </View>
      ) : null}

      {statusMessage ? (
        <View
          style={[
            styles.statusBanner,
            {
              backgroundColor: bannerStyle.backgroundColor,
              borderColor: bannerStyle.borderColor,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: bannerStyle.textColor }]}>
            {statusMessage}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
  },
  header: {
    marginBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: colors.primary[800],
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    color: colors.slate[900],
  },
  vehiclePanel: {
    backgroundColor: colors.primary[50],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary[100],
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  panelLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: colors.primary[800],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  vehicleName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    color: colors.slate[700],
  },
  registrationNumber: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: colors.slate[900],
    letterSpacing: 1,
  },
  reportedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.slate[100],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate[200],
  },
  reportedLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.slate[600],
    flexShrink: 0,
  },
  reportedValue: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.slate[900],
    textAlign: 'right',
  },
  statusBanner: {
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
});
