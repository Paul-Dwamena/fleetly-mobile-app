import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { Card, StatusBadge } from '../../../components/common';
import { colors, spacing, surfaces, typography } from '../../../theme';
import { formatDate } from '../../../utils/format/date';

function getVehicleStatusBadge(status) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'active') {
    return { label: 'Active', status: 'active' };
  }

  if (normalized === 'maintenance' || normalized === 'in_maintenance') {
    return { label: 'In maintenance', status: 'pending' };
  }

  if (normalized === 'pending') {
    return { label: 'Pending', status: 'pending' };
  }

  if (normalized === 'completed' || normalized === 'expired' || normalized === 'inactive') {
    return {
      label: normalized.replace(/\b\w/g, (letter) => letter.toUpperCase()),
      status: 'inactive',
    };
  }

  return {
    label: status
      ? String(status).replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
      : 'Unknown',
    status: 'inactive',
  };
}

function getVehicle(assignment) {
  return assignment?.vehicle ?? assignment?.asset ?? assignment;
}

function getVehicleLabel(vehicle) {
  if (vehicle?.vehicleName) {
    return vehicle.vehicleName;
  }

  return [vehicle?.make, vehicle?.model].filter(Boolean).join(' ');
}

function getPlateNumber(vehicle) {
  return vehicle?.plateNumber
    ?? vehicle?.registrationPlate
    ?? vehicle?.registrationNumber
    ?? '';
}

function getAssignmentType(assignment) {
  return String(assignment?.assignmentType ?? assignment?.type ?? '').trim();
}

function isPrimaryAssignment(assignment) {
  return getAssignmentType(assignment).toLowerCase() === 'primary';
}

function getAssignmentTypeLabel(assignment, isPrimary = false) {
  if (isPrimary || isPrimaryAssignment(assignment)) {
    return 'Primary';
  }

  const type = getAssignmentType(assignment);
  if (!type) {
    return 'Other';
  }

  return type
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getAssignmentStatus(assignment) {
  const vehicle = getVehicle(assignment);
  const status = assignment?.vehicleStatus ?? assignment?.status ?? vehicle?.status;
  if (status) {
    return status;
  }

  if (typeof assignment?.active === 'boolean') {
    return assignment.active ? 'active' : 'inactive';
  }

  return null;
}

function getStartDate(assignment) {
  return assignment?.startDate ?? assignment?.effectiveDate ?? assignment?.startedAt;
}

function getEndDate(assignment) {
  return assignment?.endDate ?? assignment?.endedAt;
}

function getDuties(assignment) {
  return Array.isArray(assignment?.duties) ? assignment.duties : [];
}

function getDutyLabel(duty, index) {
  if (typeof duty === 'string') {
    return `Duty ${index + 1}`;
  }

  return duty?.name ?? duty?.title ?? duty?.description ?? 'Duty';
}

function InfoRow({ icon, label, value }) {
  if (!value) {
    return null;
  }

  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={19} color={colors.slate[500]} />
      <View style={styles.infoTextGroup}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function AssignmentTypeBadge({ assignment, primary = false }) {
  const isPrimary = primary || isPrimaryAssignment(assignment);
  return (
    <View style={[styles.typeBadge, isPrimary ? styles.primaryTypeBadge : styles.otherTypeBadge]}>
      <Icon
        name={isPrimary ? 'star' : 'swap-horizontal-outline'}
        size={14}
        color={isPrimary ? colors.primary[800] : colors.slate[600]}
      />
      <Text style={[styles.typeBadgeText, isPrimary ? styles.primaryTypeText : styles.otherTypeText]}>
        {getAssignmentTypeLabel(assignment, primary)}
      </Text>
    </View>
  );
}

export default function AssignedVehicleCard({
  vehicle,
  primaryAssignment,
  otherAssignments = [],
}) {
  const [modalMode, setModalMode] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [returnMode, setReturnMode] = useState(null);

  const otherAssignmentList = Array.isArray(otherAssignments) ? otherAssignments : [];
  const primaryRecord = primaryAssignment !== undefined
    ? primaryAssignment
    : otherAssignmentList.length === 0
      ? vehicle
      : null;
  const primaryVehicle = primaryRecord ? getVehicle(primaryRecord) : null;
  const primaryLabel = getVehicleLabel(primaryVehicle) || getVehicleLabel(vehicle);
  const primaryPlate = getPlateNumber(primaryVehicle) || getPlateNumber(vehicle);
  const primaryStatus = primaryRecord
    ? getVehicleStatusBadge(getAssignmentStatus(primaryRecord))
    : null;

  const closeModal = () => {
    setModalMode(null);
    setSelectedAssignment(null);
    setReturnMode(null);
  };

  const openDuties = (assignment, backTo) => {
    setSelectedAssignment(assignment);
    setReturnMode(backTo);
    setModalMode('duties');
  };

  const handleBack = () => {
    if (modalMode === 'duties') {
      setModalMode(returnMode === 'details' ? 'details' : null);
      setReturnMode(null);
    } else if (modalMode === 'details') {
      setModalMode('assignments');
    } else {
      closeModal();
    }
  };

  const modalTitle = {
    assignments: 'Other assignments',
    details: 'Assignment details',
    duties: 'Assigned duties',
  }[modalMode];

  return (
    <Card comfortable style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <View style={styles.iconWrap}>
            <Icon name="car-sport" size={26} color={colors.primary[700]} />
          </View>
          <Text style={styles.sectionTitle}>Your vehicles</Text>
        </View>
        {primaryRecord ? (
          <View style={styles.assignmentBadgeRow}>
            <AssignmentTypeBadge assignment={primaryRecord} primary />
            {primaryStatus ? (
              <StatusBadge
                label={primaryStatus.label}
                status={primaryStatus.status}
                size="compact"
              />
            ) : null}
          </View>
        ) : null}
      </View>

      {primaryRecord ? (
        <View style={styles.body}>
          <View style={styles.platePanel}>
            <Text style={styles.plateLabel}>Registration plate</Text>
            <Text style={styles.plateNumber} accessibilityRole="text">
              {primaryPlate || 'Not provided'}
            </Text>
            <Text style={styles.vehicleNameFooter} numberOfLines={1}>
              {primaryLabel || 'Assigned vehicle'}
            </Text>
          </View>

          <View style={styles.metadata}>
            <InfoRow
              icon="calendar-outline"
              label="Assignment starts"
              value={formatDate(getStartDate(primaryRecord))}
            />
            {primaryRecord?.remarks || primaryVehicle?.remarks ? (
              <InfoRow
                icon="chatbubble-ellipses-outline"
                label="Remarks"
                value={primaryRecord?.remarks ?? primaryVehicle?.remarks}
              />
            ) : null}
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => openDuties(primaryRecord, 'card')}
              style={({ pressed }) => [styles.actionButton, styles.secondaryAction, pressed && styles.pressed]}
            >
              <Icon name="list-outline" size={18} color={colors.primary[700]} />
              <Text style={styles.secondaryActionText}>View duties</Text>
            </Pressable>
            {otherAssignmentList.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setModalMode('assignments')}
                style={({ pressed }) => [styles.actionButton, styles.primaryAction, pressed && styles.pressed]}
              >
                <Text style={styles.primaryActionText}>View other assignments</Text>
                <Icon name="chevron-forward" size={18} color={colors.white} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <Icon
                name="car-outline"
              size={28}
              color={colors.slate[400]}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {otherAssignmentList.length > 0 ? 'No primary vehicle assigned' : 'No vehicle assigned'}
          </Text>
          <Text style={styles.emptyText}>
            {otherAssignmentList.length > 0
              ? 'You have other vehicle assignments available to view.'
              : 'Contact your fleet manager if you need a vehicle for your route.'}
          </Text>
          {otherAssignmentList.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setModalMode('assignments')}
              style={({ pressed }) => [styles.actionButton, styles.primaryAction, styles.emptyAction, pressed && styles.pressed]}
            >
              <Text style={styles.primaryActionText}>View other assignments</Text>
              <Icon name="chevron-forward" size={18} color={colors.white} />
            </Pressable>
          ) : null}
        </View>
      )}

      <Modal
        visible={Boolean(modalMode)}
        transparent
        animationType="slide"
        onRequestClose={handleBack}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close assignment details"
            onPress={closeModal}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={modalMode === 'assignments' ? 'Close' : 'Go back'}
                onPress={handleBack}
                style={styles.modalHeaderButton}
              >
                <Icon
                  name={modalMode === 'assignments' ? 'close' : 'chevron-back'}
                  size={23}
                  color={colors.slate[700]}
                />
              </Pressable>
              <Text style={styles.modalTitle}>{modalTitle}</Text>
              <View style={styles.modalHeaderSpacer} />
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              {modalMode === 'assignments' ? (
                otherAssignmentList.length > 0 ? (
                  otherAssignmentList.map((assignment, index) => {
                    const itemVehicle = getVehicle(assignment);
                    const itemStatus = getVehicleStatusBadge(getAssignmentStatus(assignment));
                    const startDate = formatDate(getStartDate(assignment));
                    const endDate = formatDate(getEndDate(assignment));

                    return (
                      <Pressable
                        key={assignment?.id ?? assignment?.assignmentId ?? index}
                        accessibilityRole="button"
                        onPress={() => {
                          setSelectedAssignment(assignment);
                          setModalMode('details');
                        }}
                        style={({ pressed }) => [styles.assignmentItem, pressed && styles.pressed]}
                      >
                        <View style={styles.assignmentItemTop}>
                          <View style={styles.assignmentItemIcon}>
                            <Icon name="car-outline" size={20} color={colors.primary[700]} />
                          </View>
                          <View style={styles.assignmentItemHeading}>
                            <Text style={styles.assignmentItemName} numberOfLines={2}>
                              {getVehicleLabel(itemVehicle) || 'Assigned vehicle'}
                            </Text>
                            <Text style={styles.assignmentItemPlate} numberOfLines={1}>
                              {getPlateNumber(itemVehicle) || 'Registration not provided'}
                            </Text>
                          </View>
                          <Icon name="chevron-forward" size={20} color={colors.slate[400]} />
                        </View>
                        <View style={styles.assignmentItemMeta}>
                          <AssignmentTypeBadge assignment={assignment} />
                          <StatusBadge label={itemStatus.label} status={itemStatus.status} size="compact" />
                        </View>
                        <View style={styles.assignmentDates}>
                          <Text style={styles.assignmentDateText}>
                            Start: {startDate || 'Not provided'}
                          </Text>
                          <Text style={styles.assignmentDateText}>
                            End: {endDate || 'Not provided'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })
                ) : (
                  <Text style={styles.emptyModalText}>No other vehicle assignments are available.</Text>
                )
              ) : null}

              {modalMode === 'details' && selectedAssignment ? (
                <AssignmentDetails
                  assignment={selectedAssignment}
                  onViewDuties={() => openDuties(selectedAssignment, 'details')}
                />
              ) : null}

              {modalMode === 'duties' && selectedAssignment ? (
                <DutiesList duties={getDuties(selectedAssignment)} />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Card>
  );
}

function AssignmentDetails({ assignment, onViewDuties }) {
  const vehicle = getVehicle(assignment);
  const status = getVehicleStatusBadge(getAssignmentStatus(assignment));
  const startDate = formatDate(getStartDate(assignment));
  const endDate = isPrimaryAssignment(assignment) ? null : formatDate(getEndDate(assignment));
  const remarks = assignment?.remarks ?? vehicle?.remarks;

  return (
    <View style={styles.detailsContent}>
      <View style={styles.detailsVehicle}>
        <Text style={styles.detailsVehicleName}>
          {getVehicleLabel(vehicle) || 'Assigned vehicle'}
        </Text>
        <Text style={styles.detailsPlate}>
          {getPlateNumber(vehicle) || 'Registration not provided'}
        </Text>
      </View>
      <View style={styles.detailsBadges}>
        <AssignmentTypeBadge assignment={assignment} />
        <StatusBadge label={status.label} status={status.status} size="compact" />
      </View>
      <View style={styles.detailRows}>
        <InfoRow icon="calendar-outline" label="Start date" value={startDate} />
        {endDate ? <InfoRow icon="calendar-clear-outline" label="End date" value={endDate} /> : null}
        {remarks ? (
          <InfoRow icon="chatbubble-ellipses-outline" label="Remarks" value={remarks} />
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onViewDuties}
        style={({ pressed }) => [styles.actionButton, styles.primaryAction, styles.detailsAction, pressed && styles.pressed]}
      >
        <Icon name="list-outline" size={18} color={colors.white} />
        <Text style={styles.primaryActionText}>View duties</Text>
        <Icon name="chevron-forward" size={18} color={colors.white} />
      </Pressable>
    </View>
  );
}

function DutiesList({ duties }) {
  if (duties.length === 0) {
    return (
      <View style={styles.noDuties}>
        <View style={styles.noDutiesIcon}>
          <Icon name="checkmark-done-outline" size={26} color={colors.primary[700]} />
        </View>
        <Text style={styles.noDutiesTitle}>No duties assigned</Text>
        <Text style={styles.emptyModalText}>
          There are no duties linked to this vehicle assignment.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.dutiesList}>
      {duties.map((duty, index) => (
        <View key={duty?.id ?? duty?.dutyId ?? index} style={styles.dutyItem}>
          <View style={styles.dutyIcon}>
            <Icon name="checkmark-circle-outline" size={20} color={colors.primary[700]} />
          </View>
          <View style={styles.dutyTextGroup}>
            <Text style={styles.dutyText}>{getDutyLabel(duty, index)}</Text>
            {typeof duty === 'string' ? (
              <Text style={styles.dutyDetailsUnavailable}>{duty}</Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
    minWidth: 0,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary[100],
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.slate[900],
    flexShrink: 1,
  },
  body: {
    gap: spacing.sm,
  },
  vehicleNameFooter: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.slate[600],
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
  assignmentBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  primaryTypeBadge: {
    backgroundColor: colors.primary[50],
    borderColor: colors.primary[200],
  },
  otherTypeBadge: {
    backgroundColor: colors.slate[100],
    borderColor: colors.slate[200],
  },
  typeBadgeText: {
    ...typography.caption,
    fontWeight: '700',
  },
  primaryTypeText: {
    color: colors.primary[800],
  },
  otherTypeText: {
    color: colors.slate[700],
  },
  platePanel: {
    backgroundColor: colors.primary[50],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary[100],
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  plateLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary[800],
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
  },
  plateNumber: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: colors.slate[900],
    letterSpacing: 1.5,
  },
  metadata: {
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  infoTextGroup: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.slate[500],
    fontWeight: '600',
  },
  infoValue: {
    ...typography.bodySmall,
    color: colors.slate[800],
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secondaryAction: {
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  secondaryActionText: {
    ...typography.label,
    color: colors.primary[800],
  },
  primaryAction: {
    flex: 1,
    backgroundColor: colors.primary[700],
  },
  primaryActionText: {
    ...typography.label,
    color: colors.white,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.slate[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.slate[800],
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.slate[600],
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  emptyAction: {
    alignSelf: 'stretch',
    flex: 0,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  modalSheet: {
    width: '100%',
    maxHeight: '88%',
    backgroundColor: surfaces.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[100],
  },
  modalHeaderButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.slate[100],
  },
  modalTitle: {
    ...typography.h3,
    color: colors.slate[900],
  },
  modalHeaderSpacer: {
    width: 40,
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  assignmentItem: {
    backgroundColor: surfaces.inset,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 16,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  assignmentItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  assignmentItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignmentItemHeading: {
    flex: 1,
    gap: 2,
  },
  assignmentItemName: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.slate[900],
  },
  assignmentItemPlate: {
    ...typography.bodySmall,
    color: colors.slate[600],
  },
  assignmentItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: spacing.sm,
  },
  assignmentDates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  assignmentDateText: {
    ...typography.caption,
    color: colors.slate[600],
  },
  emptyModalText: {
    ...typography.bodySmall,
    color: colors.slate[600],
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  detailsContent: {
    gap: spacing.lg,
  },
  detailsVehicle: {
    gap: spacing.xs,
  },
  detailsVehicleName: {
    ...typography.h3,
    color: colors.slate[900],
  },
  detailsPlate: {
    ...typography.body,
    color: colors.slate[600],
  },
  detailsBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  detailRows: {
    gap: spacing.md,
  },
  detailsAction: {
    flex: 0,
  },
  noDuties: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  noDutiesIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  noDutiesTitle: {
    ...typography.h3,
    color: colors.slate[800],
  },
  dutiesList: {
    gap: spacing.sm,
  },
  dutyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: surfaces.inset,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate[200],
  },
  dutyIcon: {
    paddingTop: 1,
  },
  dutyText: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  dutyTextGroup: {
    flex: 1,
  },
  dutyDetailsUnavailable: {
    ...typography.caption,
    color: colors.slate[500],
  },
});
