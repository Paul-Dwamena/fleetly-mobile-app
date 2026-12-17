
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { StatusBadge } from '../../../components/common';
import { listItemStyles as styles } from '../../../components/common/listItemStyles';
import { colors, spacing } from '../../../theme';
import { formatDateTime } from '../../../utils/format/date';
import { getStatusBadge } from '../utils/issueStatus';

export default function IssueListItem({ report, onPress, isLast = false }) {
  const statusBadge = getStatusBadge(report.status);

  return (
    <TouchableOpacity
      style={[styles.row, isLast && styles.rowLast]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.content}>
        <Text style={[styles.title, localStyles.title]}>
          Vehicle Issue Report
        </Text>

        <Text style={localStyles.vehicleName}>
          {report.vehicleMake} {report.vehicleModel} - {report.vehicleRegistrationNumber}
        </Text>

        <Text style={styles.meta}>
          {formatDateTime(report.reportedAt)}
        </Text>

        <View style={[styles.badgeRow, localStyles.metricsRow]}>
          <View style={localStyles.labeledPill}>
            <Text style={localStyles.inlineLabel}>Status:</Text>
            <StatusBadge
              size="compact"
              label={statusBadge.label}
              status={statusBadge.status}
            />
          </View>

          <Text style={localStyles.inlineLabel}>
            Issues: {report.issues?.length || 0}
          </Text>
        </View>
      </View>

      <Icon
        name="chevron-forward"
        size={18}
        color={colors.slate[400]}
      />
    </TouchableOpacity>
  );
}

const localStyles = StyleSheet.create({
  title: {
    fontSize: 14,
    lineHeight: 20,
  },
  vehicleName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.slate[800],
    marginTop: spacing.xs,
  },
  metricsRow: {
    alignItems: 'center',
    marginTop: spacing.sm,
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
