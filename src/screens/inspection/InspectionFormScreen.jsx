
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
import { useSelector } from 'react-redux';

import {
  AlertBanner,
  ConfirmModal,
  LoadingSpinner,
  Screen,
  ScreenActionButton,
  Section,
  useConfirmModal,
} from '../../components/common';

import ChecklistItem from './components/ChecklistItem';
import InspectionFormSummaryCard from './components/InspectionFormSummaryCard';

import {
  createInspection,
  getInspectionTemplate,
} from '../../services/inspectionService';

import { getDriverOverview } from '../../services/driverService';
import { getApiError } from '../../utils/api/error';
import { colors, spacing } from '../../theme';

function getSelectedTemplate(data, selectedTemplateId) {
  const templates = Array.isArray(data?.content) ? data.content : [data];

  const selectedTemplate = templates.find(
    item => item?.id === selectedTemplateId,
  );

  if (!selectedTemplate) {
    throw new Error('The selected inspection template could not be loaded.');
  }

  const items = Array.isArray(selectedTemplate.items)
    ? [...selectedTemplate.items].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
      )
    : [];

  return { ...selectedTemplate, items };
}

function getAssignedVehicles(overview) {
  const assignments = [
    overview?.primaryAssignment,
    ...(overview?.otherAssignments ?? []),
  ];

  const uniqueVehicles = new Map();

  assignments.forEach(assignment => {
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

export default function InspectionFormScreen({ route, navigation }) {
  const { templateId } = route.params;

  const authUser = useSelector(state => state.auth.user);

  const { confirm, confirmModalProps } = useConfirmModal();

  const [template, setTemplate] = useState(null);

  const [vehicleOptions, setVehicleOptions] = useState([]);
  const [vehicleId, setVehicleId] = useState(null);
  const [vehicleModalVisible, setVehicleModalVisible] = useState(false);

  const [answers, setAnswers] = useState({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const scrollRef = useRef(null);

  const selectedVehicle = vehicleOptions.find(
    vehicle => vehicle.vehicleId === vehicleId,
  );

  const showError = message => {
    setError(message);

    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    let mounted = true;

    const loadFormData = async () => {
      try {
        setError('');
        setLoading(true);

        const [templateResponse, overview] = await Promise.all([
          getInspectionTemplate(templateId),
          getDriverOverview(),
        ]);

        const templateData = getSelectedTemplate(
          templateResponse,
          templateId,
        );

        const vehicles = getAssignedVehicles(overview);

        const primaryVehicleId =
          overview?.primaryAssignment?.active
            ? overview.primaryAssignment.vehicleId
            : null;

        const defaultVehicleId =
          vehicles.find(
            vehicle => vehicle.vehicleId === primaryVehicleId,
          )?.vehicleId ??
          vehicles[0]?.vehicleId ??
          null;

        const initialAnswers = {};

        (templateData.items ?? []).forEach(item => {
          initialAnswers[item.id] = {
            passed: null,
            remarks: '',
          };
        });

        if (!mounted) {
          return;
        }

        setTemplate(templateData);
        setVehicleOptions(vehicles);
        setVehicleId(defaultVehicleId);
        setAnswers(initialAnswers);
      } catch (err) {
        if (mounted) {
          showError(getApiError(err));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadFormData();

    return () => {
      mounted = false;
    };
  }, [templateId]);

  useEffect(() => {
    if (template?.name) {
      navigation.setOptions({ title: template.name });
    }
  }, [template?.name, navigation]);

  const updateAnswer = (itemId, field, value) => {
    if (error) {
      setError('');
    }

    setAnswers(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value,
      },
    }));
  };

  const handleVehicleSelect = selectedId => {
    setVehicleId(selectedId);
    setVehicleModalVisible(false);
    setError('');
  };

  const submitInspection = async () => {
    const items = template?.items ?? [];

    setError('');
    setSubmitting(true);

    try {
      const payload = {
        vehicleId,
        templateId: template.id,
        operatorId: authUser.id,

        items: items
          .filter(
            item =>
              answers[item.id]?.passed === true ||
              answers[item.id]?.passed === false,
          )
          .map(item => {
            const answer = answers[item.id];

            return {
              templateItemId: item.id,
              result: answer.passed ? 'PASS' : 'FAIL',
              question: item.question,
              comment: (answer.remarks ?? '').trim(),
              displayOrder: item.displayOrder,
              vehicleComponentId: item.vehicleComponentId,
            };
          }),
      };

      const result = await createInspection(payload);

      Alert.alert(
        'Inspection submitted',
        'Your vehicle inspection has been recorded.',
        [
          {
            text: 'View details',
            onPress: () =>
              navigation.replace('InspectionDetail', {
                inspectionId: result.id,
              }),
          },
        ],
      );
    } catch (err) {
      showError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPress = () => {
    if (!vehicleId) {
      showError(
        'Please select a vehicle assigned to you before submitting.',
      );
      return;
    }

    if (!authUser?.id) {
      showError(
        'Unable to identify your driver account. Please sign in again.',
      );
      return;
    }

    if (!template?.id) {
      showError('The selected inspection template is unavailable.');
      return;
    }

    const items = template.items ?? [];

    const incomplete = items.find(
      item =>
        item.required === true &&
        answers[item.id]?.passed !== true &&
        answers[item.id]?.passed !== false,
    );

    if (incomplete) {
      showError('Please answer all required inspection questions.');
      return;
    }

    confirm({
      title: 'Submit inspection?',
      message:
        'Your checklist answers will be sent to your fleet manager. You cannot edit them after submitting.',
      confirmLabel: 'Submit',
      onConfirm: submitInspection,
    });
  };

  if (loading) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  const items = template?.items ?? [];

  return (
    <Screen scroll scrollRef={scrollRef}>
      {template ? (
        <InspectionFormSummaryCard template={template} />
      ) : null}

      <Section
        title="Inspection Vehicle"
        subtitle="Select the assigned vehicle being inspected"
        style={styles.section}
        compactHeading
      >
        <Pressable
          style={styles.vehicleSelector}
          onPress={() => setVehicleModalVisible(true)}
          disabled={vehicleOptions.length === 0}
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
          <Text style={styles.emptyText}>
            You currently have no active vehicle assignments. Contact your
            fleet manager.
          </Text>
        ) : null}
      </Section>

      <Section
        title="Checklist"
        subtitle="Mark each item as pass or fail"
        style={styles.section}
        contentStyle={{
          paddingVertical: 10,
          backgroundColor: colors.primary[50],
        }}
        contentFlush
        compactHeading
      >
        {items.map((item, index) => (
          <ChecklistItem
            key={item.id}
            item={item}
            passed={answers[item.id]?.passed}
            remarks={answers[item.id]?.remarks ?? ''}
            isLast={index === items.length - 1}
            onPassChange={value =>
              updateAnswer(item.id, 'passed', value)
            }
            onRemarksChange={value =>
              updateAnswer(item.id, 'remarks', value)
            }
          />
        ))}
      </Section>

      <AlertBanner message={error} />

      <ScreenActionButton
        title="Submit inspection"
        onPress={handleSubmitPress}
        loading={submitting}
        compact
      />

      <ConfirmModal {...confirmModalProps} />

      <Modal
        visible={vehicleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setVehicleModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setVehicleModalVisible(false)}
        >
          <Pressable
            style={styles.modalContent}
            onPress={event => event.stopPropagation()}
          >
            <Text style={styles.modalTitle}>
              Select Inspection Vehicle
            </Text>

            <Text style={styles.modalSubtitle}>
              Choose one of your active vehicle assignments.
            </Text>

            <ScrollView
              style={styles.vehicleList}
              showsVerticalScrollIndicator={false}
            >
              {vehicleOptions.map(vehicle => {
                const isSelected = vehicle.vehicleId === vehicleId;

                return (
                  <Pressable
                    key={vehicle.vehicleId}
                    style={[
                      styles.vehicleOption,
                      isSelected && styles.selectedVehicleOption,
                    ]}
                    onPress={() =>
                      handleVehicleSelect(vehicle.vehicleId)
                    }
                  >
                    <View style={styles.vehicleOptionInfo}>
                      <Text style={styles.vehicleOptionName}>
                        {vehicle.vehicleName}
                      </Text>

                      <Text style={styles.vehicleOptionPlate}>
                        {vehicle.plateNumber}
                      </Text>

                      <Text style={styles.vehicleOptionType}>
                        {vehicle.assignmentType} ASSIGNMENT
                      </Text>
                    </View>

                    {isSelected ? (
                      <Text style={styles.selectedIndicator}>✓</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              style={styles.closeButton}
              onPress={() => setVehicleModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 0,
  },

  vehicleSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
  },

  vehicleInfo: {
    flex: 1,
  },

  vehicleName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },

  vehiclePlate: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },

  assignmentType: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 5,
  },

  changeText: {
    color: '#2563EB',
    fontWeight: '600',
    fontSize: 13,
    marginLeft: 12,
  },

  emptyText: {
    fontSize: 13,
    color: '#DC2626',
    marginTop: 10,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },

  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    maxHeight: '75%',
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },

  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
    marginBottom: 16,
  },

  vehicleList: {
    flexGrow: 0,
  },

  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginBottom: 10,
  },

  selectedVehicleOption: {
    borderColor: colors.primary[500] ?? '#2563EB',
    backgroundColor: colors.primary[50],
  },

  vehicleOptionInfo: {
    flex: 1,
  },

  vehicleOptionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },

  vehicleOptionPlate: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },

  vehicleOptionType: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 5,
    fontWeight: '600',
  },

  selectedIndicator: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2563EB',
    marginLeft: 12,
  },

  closeButton: {
    alignItems: 'center',
    padding: 13,
    marginTop: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
  },

  closeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
});
