import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { StatusBadge } from '../../../components/common';
import { listItemStyles as styles } from '../../../components/common/listItemStyles';
import { colors, spacing } from '../../../theme';
import { formatDateTime } from '../../../utils/format/date';
import { getSeverityBadge, getStatusBadge } from '../utils/accidentStatus';

function LabeledPill({ label, badgeLabel, status }) {
  return (
    <View style={localStyles.labeledPill}>
      <Text style={localStyles.inlineLabel}>{label}</Text>
      <StatusBadge size="compact" label={badgeLabel} status={status} />
    </View>
  );
}

export default function AccidentListItem({ accident, onPress, isLast = false }) {
  const statusBadge = getStatusBadge(accident.status);
  const severityBadge = getSeverityBadge(accident.severity);
  const registrationNumber =
    accident.vehicle?.plateNumber ??
    accident.vehicle?.registrationPlate ??
    accident.vehicle?.registrationNumber ??
    accident.vehicleRegistrationNumber ??
    accident.registrationNumber;

  return (
    <TouchableOpacity
      style={[styles.row, isLast && styles.rowLast]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.content}>
        <Text style={[styles.title, localStyles.title]} numberOfLines={1}>
          Case Number: {accident.caseNumber}
        </Text>
        <Text style={[styles.meta, localStyles.meta]} numberOfLines={1}>
          {formatDateTime(accident.incidentDate)}
        </Text>
        {registrationNumber ? (
          <Text style={[styles.meta, localStyles.registration]} numberOfLines={1}>
            {registrationNumber}
          </Text>
        ) : null}
        <View style={[styles.badgeRow, localStyles.metricsRow]}>
          <LabeledPill
            label="Status:"
            badgeLabel={statusBadge.label}
            status={statusBadge.status}
          />
          <LabeledPill
            label="Severity:"
            badgeLabel={severityBadge.label}
            status={severityBadge.status}
          />
        </View>
      </View>
      <Icon name="chevron-forward" size={18} color={colors.slate[400]} />
    </TouchableOpacity>
  );
}

const localStyles = StyleSheet.create({
  metricsRow: {
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
  },
  meta: {
    fontSize: 13,
    lineHeight: 18,
  },
  registration: {
    marginTop: 1,
  },
  labeledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inlineLabel: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.slate[500],
    fontWeight: '600',
  },
});
