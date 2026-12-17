import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';
import {
  AlertBanner,
  ConfirmModal,
  Input,
  LoadingSpinner,
  Screen,
  ScreenActionButton,
  Section,
  useConfirmModal,
} from '../../components/common';
import { getDriverOverview } from '../../services/driverService';
import { createIssue } from '../../services/issueService';
import { colors, spacing, surfaces, typography } from '../../theme';
import { getApiError } from '../../utils/api/error';
import ComponentLevelSelect from './components/ComponentLevelSelect';
import IssueTypeSelector from './components/IssueTypeSelector';
import PrioritySelector from './components/PrioritySelector';
import ReportIssueIntroCard from './components/ReportIssueIntroCard';

function createIssueDraft() {
  return {
    vehicleComponentId: '',
    vehicleComponentName: '',
    vehicleComponentPath: [],
    issueTypeId: '',
    issueTypeName: '',
    priority: '',
    symptoms: [],
    observations: [],
  };
}

function cleanLineItems(items = []) {
  return items.map((item) => item.trim()).filter(Boolean);
}

function getAssignedVehicles(overview) {
  const assignments = [
    overview?.primaryAssignment,
    ...(Array.isArray(overview?.otherAssignments)
      ? overview.otherAssignments
      : []),
  ];
  const uniqueVehicles = new Map();

  assignments.forEach((assignment) => {
    if (!assignment?.active || !assignment?.vehicleId) {
      return;
    }

    if (!uniqueVehicles.has(assignment.vehicleId)) {
      uniqueVehicles.set(assignment.vehicleId, {
        vehicleId: assignment.vehicleId,
        vehicleName: assignment.vehicleName ?? 'Vehicle',
        plateNumber: assignment.registrationPlate ?? '',
        assignmentType: assignment.assignmentType,
      });
    }
  });

  return Array.from(uniqueVehicles.values());
}

export default function ReportIssueScreen({ navigation }) {
  const authUser = useSelector((state) => state.auth.user);
  const { confirm, confirmModalProps } = useConfirmModal();
  const [vehicleId, setVehicleId] = useState(null);
  const [vehicleOptions, setVehicleOptions] = useState([]);
  const [vehicleModalVisible, setVehicleModalVisible] = useState(false);
  const [odometerReading, setOdometerReading] = useState('');
  const [drivable, setDrivable] = useState(true);
  const [issues, setIssues] = useState([]);
  const [issueDraft, setIssueDraft] = useState(createIssueDraft);
  const [issueModalVisible, setIssueModalVisible] = useState(false);
  const [issueModalError, setIssueModalError] = useState('');
  const [editingIssueId, setEditingIssueId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);
  const nextIssueId = useRef(1);
  const selectedVehicle = vehicleOptions.find(
    (vehicle) => vehicle.vehicleId === vehicleId,
  );

  const showError = (message) => {
    setError(message);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  const clearError = () => {
    if (error) {
      setError('');
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadVehicle = async () => {
      try {
        setError('');
        setLoading(true);
        const overview = await getDriverOverview();
        const vehicles = getAssignedVehicles(overview);
        const primaryVehicleId = overview?.primaryAssignment?.active
          ? overview.primaryAssignment.vehicleId
          : null;
        const defaultVehicleId =
          vehicles.find((vehicle) => vehicle.vehicleId === primaryVehicleId)
            ?.vehicleId ??
          vehicles[0]?.vehicleId ??
          null;

        if (isMounted) {
          setVehicleOptions(vehicles);
          setVehicleId(defaultVehicleId);
        }
      } catch (err) {
        if (isMounted) {
          showError(getApiError(err));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadVehicle();
    return () => {
      isMounted = false;
    };
  }, []);

  const updateIssueDraft = (updates) => {
    setIssueModalError('');
    setIssueDraft((current) => ({ ...current, ...updates }));
  };

  const updateDraftLineItems = (field, values) => {
    setIssueModalError('');
    setIssueDraft((current) => ({ ...current, [field]: values }));
  };

  const openIssueModal = () => {
    setIssueDraft(createIssueDraft());
    setEditingIssueId(null);
    setIssueModalError('');
    setIssueModalVisible(true);
  };

  const openEditIssueModal = (issue) => {
    setIssueDraft({
      ...issue,
      symptoms: [...(issue.symptoms ?? [])],
      observations: [...(issue.observations ?? [])],
      vehicleComponentPath: [...(issue.vehicleComponentPath ?? [])],
    });
    setEditingIssueId(issue.id);
    setIssueModalError('');
    setIssueModalVisible(true);
  };

  const closeIssueModal = () => {
    setIssueModalVisible(false);
    setIssueModalError('');
    setEditingIssueId(null);
  };

  const handleVehicleSelect = (selectedId) => {
    setVehicleId(selectedId);
    setVehicleModalVisible(false);
    clearError();
  };

  const addIssue = () => {
    if (
      !issueDraft.vehicleComponentId ||
      !issueDraft.issueTypeId ||
      !issueDraft.priority
    ) {
      setIssueModalError(
        'Select a vehicle component, issue type, and priority.',
      );
      return;
    }

    const issue = {
      ...issueDraft,
      id: editingIssueId ?? nextIssueId.current,
      symptoms: cleanLineItems(issueDraft.symptoms),
      observations: cleanLineItems(issueDraft.observations),
    };
    if (editingIssueId !== null) {
      setIssues((current) =>
        current.map((item) => (item.id === editingIssueId ? issue : item)),
      );
    } else {
      nextIssueId.current += 1;
      setIssues((current) => [...current, issue]);
    }
    setIssueDraft(createIssueDraft());
    closeIssueModal();
    clearError();
  };

  const removeIssue = (issueId) => {
    setIssues((current) => current.filter((issue) => issue.id !== issueId));
    clearError();
  };

  const submitReport = async () => {
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        vehicleId,
        odometerReading: Number(odometerReading.trim()),
        drivable,
        reporterType: 'DRIVER',
        reporterId: authUser.id,
        issues: issues.map((issue) => ({
          vehicleComponentId: issue.vehicleComponentId,
          issueTypeId: issue.issueTypeId,
          priority: issue.priority,
          symptoms: cleanLineItems(issue.symptoms),
          observations: cleanLineItems(issue.observations),
          photos: [],
        })),
      };

      console.log('Submitting issue report with payload:', payload);

      const result = await createIssue(payload);
      Alert.alert(
        'Issue reported',
        'Your fleet manager has been notified.',
        [
          {
            text: 'View details',
            onPress: () =>
              navigation.replace('IssueDetail', { issueId: result.id }),
          },
        ],
      );
    } catch (err) {
      showError(getApiError(err));
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPress = () => {
    if (!vehicleId) {
      showError('No vehicle is assigned to you. Contact your fleet manager.');
      return;
    }

    if (!authUser?.id) {
      showError('Unable to identify your driver account. Please sign in again.');
      return;
    }

    const reading = Number(odometerReading.trim());
    if (
      !odometerReading.trim() ||
      !Number.isFinite(reading) ||
      reading < 0
    ) {
      showError('Enter a valid, non-negative odometer reading.');
      return;
    }

    if (issues.length === 0) {
      showError('Add at least one issue before submitting.');
      return;
    }

    confirm({
      title: 'Submit issue report?',
      message:
        'Your fleet manager will be notified about the vehicle issue report.',
      confirmLabel: 'Submit',
      onConfirm: submitReport,
    });
  };

  if (loading) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.screenContent}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ReportIssueIntroCard vehicleName={selectedVehicle?.vehicleName ?? ''} />

        <Section
          title="Issue vehicle"
          subtitle="Select the assigned vehicle being reported"
          style={styles.section}
          compactHeading
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select issue vehicle"
            onPress={() => setVehicleModalVisible(true)}
            disabled={vehicleOptions.length === 0}
            style={[
              styles.vehicleSelector,
              vehicleOptions.length === 0 && styles.vehicleSelectorDisabled,
            ]}
          >
            <View style={styles.vehicleInfo}>
              <Text style={styles.vehicleName}>
                {selectedVehicle?.vehicleName ?? 'Select a vehicle'}
              </Text>
              <Text style={styles.vehiclePlate}>
                {selectedVehicle?.plateNumber ?? 'No vehicle selected'}
              </Text>
              {selectedVehicle?.assignmentType ? (
                <Text style={styles.assignmentType}>
                  {selectedVehicle.assignmentType} ASSIGNMENT
                </Text>
              ) : null}
            </View>
            <Text style={styles.changeText}>
              {vehicleOptions.length > 0 ? 'Change' : 'Unavailable'}
            </Text>
          </Pressable>

          {vehicleOptions.length === 0 ? (
            <Text style={styles.emptyVehicleText}>
              You currently have no active vehicle assignments. Contact your
              fleet manager.
            </Text>
          ) : null}
        </Section>

        <Section
          title="Vehicle condition"
          subtitle="Add the odometer reading and current drivability"
          style={styles.section}
          compactHeading
        >
          <Input
            label="Odometer reading"
            value={odometerReading}
            onChangeText={(value) => {
              clearError();
              setOdometerReading(value);
            }}
            placeholder="Enter current mileage"
            keyboardType="decimal-pad"
            compact
          />

          <View style={styles.drivableField}>
            <Text style={styles.fieldLabel}>Can the vehicle be driven?</Text>
            <View style={styles.drivableOptions}>
              {[
                { label: 'Yes', value: true },
                { label: 'No', value: false },
              ].map((option) => {
                const selected = drivable === option.value;
                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      clearError();
                      setDrivable(option.value);
                    }}
                    style={[
                      styles.drivableOption,
                      selected && styles.drivableOptionSelected,
                    ]}
                  >
                    <Icon
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={18}
                      color={selected ? colors.primary[700] : colors.slate[500]}
                    />
                    <Text
                      style={[
                        styles.drivableText,
                        selected && styles.drivableTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Section>

        <Section
          title={`Issues (${issues.length})`}
          subtitle="Add, review, or remove reported issues"
          style={styles.section}
          compactHeading
        >
          {issues.length === 0 ? (
            <Text style={styles.emptyMessage}>
              No issues added. Use the + button to add an issue.
            </Text>
          ) : (
            <View style={styles.issueList}>
              {issues.map((issue, index) => (
                <IssueLineItem
                  key={issue.id}
                  issue={issue}
                  index={index}
                  onEdit={() => openEditIssueModal(issue)}
                  onRemove={() => removeIssue(issue.id)}
                />
              ))}
            </View>
          )}
        </Section>

        <AlertBanner message={error} />

        <ScreenActionButton
          title="Submit report"
          variant="danger"
          onPress={handleSubmitPress}
          loading={submitting}
          compact
        />
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add issue"
        onPress={openIssueModal}
        style={styles.floatingButton}
      >
        <Icon name="add" size={28} color={colors.white} />
      </Pressable>

      <IssueEditorModal
        visible={issueModalVisible}
        issue={issueDraft}
        isEditing={editingIssueId !== null}
        error={issueModalError}
        onChange={updateIssueDraft}
        onChangeLineItems={updateDraftLineItems}
        onClose={closeIssueModal}
        onSave={addIssue}
      />
      <AssignedVehicleModal
        visible={vehicleModalVisible}
        vehicles={vehicleOptions}
        selectedVehicleId={vehicleId}
        onSelect={handleVehicleSelect}
        onClose={() => setVehicleModalVisible(false)}
      />
      <ConfirmModal {...confirmModalProps} />
    </Screen>
  );
}

function AssignedVehicleModal({
  visible,
  vehicles,
  selectedVehicleId,
  onSelect,
  onClose,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.vehicleModalOverlay} onPress={onClose}>
        <Pressable
          style={styles.vehicleModalContent}
          onPress={(event) => event.stopPropagation()}
        >
          <Text style={styles.vehicleModalTitle}>Select issue vehicle</Text>
          <Text style={styles.vehicleModalSubtitle}>
            Choose one of your active vehicle assignments.
          </Text>

          <ScrollView
            style={styles.vehicleModalList}
            showsVerticalScrollIndicator={false}
          >
            {vehicles.map((vehicle) => {
              const isSelected = vehicle.vehicleId === selectedVehicleId;
              return (
                <Pressable
                  key={vehicle.vehicleId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onSelect(vehicle.vehicleId)}
                  style={[
                    styles.vehicleOption,
                    isSelected && styles.selectedVehicleOption,
                  ]}
                >
                  <View style={styles.vehicleOptionInfo}>
                    <Text style={styles.vehicleOptionName}>
                      {vehicle.vehicleName}
                    </Text>
                    <Text style={styles.vehicleOptionPlate}>
                      {vehicle.plateNumber || 'Registration unavailable'}
                    </Text>
                    {vehicle.assignmentType ? (
                      <Text style={styles.vehicleOptionType}>
                        {vehicle.assignmentType} ASSIGNMENT
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? (
                    <Icon
                      name="checkmark-circle"
                      size={21}
                      color={colors.primary[700]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.vehicleModalClose}
          >
            <Text style={styles.vehicleModalCloseText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function IssueLineItem({ issue, index, onEdit, onRemove }) {
  const details = [
    issue.vehicleComponentName,
    issue.issueTypeName,
    issue.priority,
  ].filter(Boolean);

  return (
    <View style={styles.issueCard}>
      <View style={styles.issueCardHeader}>
        <View style={styles.issueCardTitleWrap}>
          <Text style={styles.issueCardTitle}>Issue {index + 1}</Text>
          <Text style={styles.issueCardMeta}>{details.join(' · ')}</Text>
        </View>
        <View style={styles.issueActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit issue ${index + 1}`}
            onPress={onEdit}
            style={styles.editIssueButton}
          >
            <Icon name="create-outline" size={17} color={colors.primary[700]} />
            <Text style={styles.editIssueText}>Edit</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove issue ${index + 1}`}
            onPress={onRemove}
            style={styles.removeIssueButton}
          >
            <Icon name="trash-outline" size={18} color={colors.danger[600]} />
          </Pressable>
        </View>
      </View>

      {issue.symptoms.length > 0 ? (
        <LineItemSummary label="Symptoms" values={issue.symptoms} />
      ) : null}
      {issue.observations.length > 0 ? (
        <LineItemSummary label="Observations" values={issue.observations} />
      ) : null}
    </View>
  );
}

function LineItemSummary({ label, values }) {
  return (
    <View style={styles.summaryGroup}>
      <Text style={styles.summaryLabel}>{label}</Text>
      {values.map((value, index) => (
        <Text key={`${label}-${index}`} style={styles.summaryValue}>
          • {value}
        </Text>
      ))}
    </View>
  );
}

function IssueEditorModal({
  visible,
  issue,
  isEditing,
  error,
  onChange,
  onChangeLineItems,
  onClose,
  onSave,
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close add issue modal"
          onPress={onClose}
          style={styles.modalBackdrop}
        />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleWrap}>
              <Text style={styles.modalTitle}>
                {isEditing ? 'Edit issue' : 'Add issue'}
              </Text>
              <Text style={styles.modalSubtitle}>
                {isEditing
                  ? 'Update the component and details for this issue.'
                  : 'Select a component and describe what you noticed.'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Icon name="close" size={22} color={colors.slate[600]} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalBody}
            contentContainerStyle={styles.modalBodyContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            <ComponentLevelSelect
              value={issue.vehicleComponentId}
              path={issue.vehicleComponentPath}
              active={visible}
              onChange={(id, component, path) =>
                onChange({
                  vehicleComponentId: id,
                  vehicleComponentName: component.name || component.code || '',
                  vehicleComponentPath: path,
                })
              }
            />

            <IssueTypeSelector
              value={issue.issueTypeId}
              active={visible}
              onChange={(id, option) =>
                onChange({
                  issueTypeId: id,
                  issueTypeName: option.label,
                })
              }
            />

            <PrioritySelector
              value={issue.priority}
              onChange={(priority) => onChange({ priority })}
            />

            <RepeatableLineItems
              label="Symptoms"
              values={issue.symptoms}
              placeholder="Enter a symptom"
              onChange={(values) => onChangeLineItems('symptoms', values)}
            />

            <RepeatableLineItems
              label="Observations"
              values={issue.observations}
              placeholder="Enter an observation"
              onChange={(values) => onChangeLineItems('observations', values)}
            />
          </ScrollView>

          {error ? <Text style={styles.modalError}>{error}</Text> : null}

          <View style={styles.modalActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onSave}
              style={styles.saveButton}
            >
              <Text style={styles.saveText}>
                {isEditing ? 'Save changes' : 'Add issue'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function RepeatableLineItems({ label, values, placeholder, onChange }) {
  const addLine = () => onChange([...values, '']);
  const updateLine = (index, value) =>
    onChange(values.map((item, currentIndex) => currentIndex === index ? value : item));
  const removeLine = (index) =>
    onChange(values.filter((_, currentIndex) => currentIndex !== index));

  return (
    <View style={styles.lineItemsBlock}>
      <View style={styles.lineItemsHeader}>
        <Text style={styles.lineItemsLabel}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={addLine}
          style={styles.addLineButton}
        >
          <Icon name="add-circle-outline" size={17} color={colors.primary[700]} />
          <Text style={styles.addLineText}>Add line</Text>
        </Pressable>
      </View>

      {values.length === 0 ? (
        <Text style={styles.lineItemsHint}>No {label.toLowerCase()} added.</Text>
      ) : null}

      {values.map((value, index) => (
        <View key={`${label}-${index}`} style={styles.lineRow}>
          <Input
            value={value}
            onChangeText={(nextValue) => updateLine(index, nextValue)}
            placeholder={placeholder}
            autoCapitalize="sentences"
            compact
            style={styles.lineInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${label.toLowerCase()} ${index + 1}`}
            onPress={() => removeLine(index)}
            style={styles.removeLineButton}
          >
            <Icon name="remove-circle-outline" size={21} color={colors.danger[600]} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    padding: 0,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 104,
  },
  section: {
    marginTop: 0,
  },
  vehicleSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  vehicleSelectorDisabled: {
    opacity: 0.7,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
  },
  vehiclePlate: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
  },
  assignmentType: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  changeText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
  },
  emptyVehicleText: {
    ...typography.caption,
    color: colors.danger[600],
    marginTop: spacing.sm,
  },
  drivableField: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.slate[800],
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  drivableOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  drivableOption: {
    minHeight: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.slate[300],
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  drivableOptionSelected: {
    borderColor: colors.primary[600],
    backgroundColor: colors.primary[50],
  },
  drivableText: {
    ...typography.bodySmall,
    color: colors.slate[700],
  },
  drivableTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
  emptyMessage: {
    ...typography.bodySmall,
    color: colors.slate[500],
    paddingVertical: spacing.sm,
  },
  issueList: {
    gap: spacing.sm,
  },
  issueCard: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  issueCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  issueActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  editIssueButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  editIssueText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  issueCardTitleWrap: {
    flex: 1,
    gap: 2,
  },
  issueCardTitle: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
  },
  issueCardMeta: {
    ...typography.caption,
    color: colors.slate[600],
  },
  removeIssueButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryGroup: {
    marginTop: spacing.sm,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.slate[500],
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryValue: {
    ...typography.caption,
    color: colors.slate[700],
    marginTop: 2,
  },
  floatingButton: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    backgroundColor: colors.primary[600],
    elevation: 6,
    shadowColor: colors.slate[900],
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
  },
  vehicleModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  vehicleModalContent: {
    maxHeight: '75%',
    padding: spacing.lg,
    borderRadius: 14,
    backgroundColor: surfaces.card,
  },
  vehicleModalTitle: {
    ...typography.h3,
    color: colors.slate[900],
    fontWeight: '700',
  },
  vehicleModalSubtitle: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  vehicleModalList: {
    flexGrow: 0,
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  selectedVehicleOption: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  vehicleOptionInfo: {
    flex: 1,
  },
  vehicleOptionName: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
  },
  vehicleOptionPlate: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
  },
  vehicleOptionType: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  vehicleModalClose: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    borderRadius: 10,
    backgroundColor: colors.slate[100],
  },
  vehicleModalCloseText: {
    ...typography.label,
    color: colors.slate[700],
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalSheet: {
    maxHeight: '92%',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: surfaces.card,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.md,
    backgroundColor: colors.slate[300],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  modalTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.slate[900],
    fontWeight: '700',
  },
  modalSubtitle: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
  },
  closeButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: colors.slate[100],
  },
  modalBody: {
    flexShrink: 1,
  },
  modalBodyContent: {
    paddingBottom: spacing.sm,
  },
  modalError: {
    ...typography.caption,
    color: colors.danger[600],
    marginTop: spacing.xs,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  cancelButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.slate[300],
    backgroundColor: colors.white,
  },
  cancelText: {
    ...typography.label,
    color: colors.slate[700],
  },
  saveButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.primary[600],
  },
  saveText: {
    ...typography.label,
    color: colors.white,
    fontWeight: '700',
  },
  lineItemsBlock: {
    marginBottom: spacing.lg,
  },
  lineItemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  lineItemsLabel: {
    ...typography.label,
    color: colors.slate[800],
    fontWeight: '700',
  },
  addLineButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  addLineText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  lineItemsHint: {
    ...typography.caption,
    color: colors.slate[500],
    marginBottom: spacing.xs,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  lineInput: {
    flex: 1,
  },
  removeLineButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
});
