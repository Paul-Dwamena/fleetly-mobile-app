import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  DateTimePickerField,
  Input,
  Section,
} from '../../../components/common';
import ComponentLevelSelect from '../../issues/components/ComponentLevelSelect';
import { listCatalogItems } from '../../../services/catalogService';
import LocationSearchField from './LocationSearchField';
import {
  getComponentPathById,
  getLevel1Options,
  getLevelOptions,
} from '../../issues/utils/vehicleComponentTreeHelpers';
import { colors, spacing, typography } from '../../../theme';

export function BasicInformationFields({
  value,
  vehicles,
  selectedVehicle,
  accidentCreated,
  onChange,
  onVehicleSelect,
}) {
  const [vehicleModalVisible, setVehicleModalVisible] = useState(false);
  const [accidentTypes, setAccidentTypes] = useState([]);
  const [accidentTypesLoading, setAccidentTypesLoading] = useState(false);
  const [accidentTypesError, setAccidentTypesError] = useState('');
  const [accidentTypesRetry, setAccidentTypesRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setAccidentTypesLoading(true);
    setAccidentTypesError('');

    listCatalogItems('ACCIDENT_TYPES')
      .then((items) => {
        if (!cancelled) {
          setAccidentTypes(items);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAccidentTypes([]);
          setAccidentTypesError(
            err?.message || 'Unable to load accident types.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAccidentTypesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accidentTypesRetry]);

  return (
    <>
      <Section
        title="Assigned vehicle"
        subtitle="Choose the vehicle involved in the accident"
        style={styles.section}
        compactHeading
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select accident vehicle"
          accessibilityState={{ disabled: vehicles.length === 0 }}
          disabled={vehicles.length === 0}
          onPress={() => setVehicleModalVisible(true)}
          style={styles.vehicleField}
        >
          <View style={styles.vehicleTextBlock}>
            <Text style={styles.vehicleName}>
              {selectedVehicle
                ? [selectedVehicle.make, selectedVehicle.model]
                    .filter(Boolean)
                    .join(' ') || selectedVehicle.vehicleName
                : 'Select a vehicle'}
            </Text>
            <Text style={styles.vehiclePlate}>
              {selectedVehicle?.plateNumber || 'Registration unavailable'}
            </Text>
            {selectedVehicle?.assignmentType ? (
              <Text style={styles.assignmentType}>
                {selectedVehicle.assignmentType} ASSIGNMENT
              </Text>
            ) : null}
          </View>
          <View style={styles.vehicleChange}>
            <Text style={styles.vehicleChangeText}>
              {vehicles.length > 0 ? 'Change' : 'Unavailable'}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.primary[700]} />
          </View>
        </Pressable>
        {vehicles.length === 0 ? (
          <Text style={styles.inlineError}>
            No active vehicle assignments are available. Contact your fleet
            manager.
          </Text>
        ) : null}
      </Section>

      <Section
        title="Incident details"
        subtitle="When and where did the accident happen?"
        style={styles.section}
        compactHeading
      >
        <DateTimePickerField
          label="Incident date & time"
          value={value.incidentDate}
          onChange={(incidentDate) => onChange({ incidentDate })}
          maximumDate={new Date()}
          compact
        />
        <LocationSearchField
          label="Location"
          value={value.location}
          onChange={(location) => onChange({ location })}
          placeholder="Search for the accident location"
        />
        <Input
          label="Description"
          value={value.description}
          onChangeText={(description) => onChange({ description })}
          placeholder="Describe what happened"
          multiline
          numberOfLines={4}
          autoCapitalize="sentences"
          compact
        />
        <SeverityChoice
          value={value.severity}
          onChange={(severity) => onChange({ severity })}
        />
        <OptionSelect
          label="Accident type"
          value={value.accidentType}
          options={accidentTypes.map((item) => ({
            value: item.id,
            label: item.label,
          }))}
          onChange={(accidentType) => onChange({ accidentType })}
          placeholder="Select accident type"
          loading={accidentTypesLoading}
          error={accidentTypesError}
          onRetry={() => setAccidentTypesRetry((count) => count + 1)}
        />

        <View style={styles.switchRow}>
          <View style={styles.switchTextBlock}>
            <Text style={styles.fieldLabel}>
              Is the vehicle currently at a different location?
            </Text>
            <Text style={styles.helperText}>
              Turn this on if it is not at the accident location.
            </Text>
          </View>
          <Switch
            value={value.vehicleAtDifferentLocation}
            onValueChange={(vehicleAtDifferentLocation) =>
              onChange({ vehicleAtDifferentLocation })
            }
            trackColor={{
              false: colors.slate[300],
              true: colors.primary[300],
            }}
            thumbColor={
              value.vehicleAtDifferentLocation
                ? colors.primary[700]
                : colors.slate[50]
            }
          />
        </View>
        {value.vehicleAtDifferentLocation ? (
          <LocationSearchField
            label="Vehicle's current location"
            value={value.vehicleCurrentLocation}
            onChange={(vehicleCurrentLocation) =>
              onChange({ vehicleCurrentLocation })
            }
            placeholder="Search for the vehicle's current location"
          />
        ) : null}
        {accidentCreated ? (
          <Text style={styles.infoText}>
            This accident has already been created. Saving changes updates the
            existing report.
          </Text>
        ) : null}
      </Section>

      <VehicleSelectionModal
        visible={vehicleModalVisible}
        vehicles={vehicles}
        selectedVehicleId={value.vehicleId}
        onSelect={(vehicleId) => {
          onVehicleSelect(vehicleId);
          setVehicleModalVisible(false);
        }}
        onClose={() => setVehicleModalVisible(false)}
      />
    </>
  );
}

export function CircumstancesFields({ value, onChange }) {
  return (
    <>
      <Section
        title="Vehicle use and load"
        subtitle="Tell us what the vehicle was being used for"
        style={styles.section}
        compactHeading
      >
        <Input
          label="Vehicle purpose"
          value={value.vehiclePurpose}
          onChangeText={(vehiclePurpose) => onChange({ vehiclePurpose })}
          placeholder="e.g. delivery, commute, business travel"
          autoCapitalize="sentences"
          compact
        />
        <YesNoField
          label="Was the vehicle being used with permission?"
          value={value.hadPermission}
          onChange={(hadPermission) => onChange({ hadPermission })}
        />
        <YesNoField
          label="Was the vehicle carrying goods?"
          value={value.goodsCarried}
          onChange={(goodsCarried) => onChange({ goodsCarried })}
        />
        {value.goodsCarried === true ? (
          <View style={styles.twoColumn}>
            <Input
              label="Unloaded weight"
              value={value.unloadedWeight}
              onChangeText={(unloadedWeight) => onChange({ unloadedWeight })}
              placeholder="0"
              keyboardType="decimal-pad"
              compact
              style={styles.columnInput}
            />
            <Input
              label="Carrying capacity"
              value={value.carryingCapacity}
              onChangeText={(carryingCapacity) => onChange({ carryingCapacity })}
              placeholder="0"
              keyboardType="decimal-pad"
              compact
              style={styles.columnInput}
            />
          </View>
        ) : null}
        {value.goodsCarried === true ? (
          <Input
            label="Weight of load"
            value={value.weightOfLoad}
            onChangeText={(weightOfLoad) => onChange({ weightOfLoad })}
            placeholder="Enter load weight"
            keyboardType="decimal-pad"
            compact
          />
        ) : null}
      </Section>

      <Section
        title="Accident circumstances"
        subtitle="Describe what happened at the time"
        style={styles.section}
        compactHeading
      >
        <Input
          label="Vehicle speed"
          value={value.vehicleSpeed}
          onChangeText={(vehicleSpeed) => onChange({ vehicleSpeed })}
          placeholder="Enter speed"
          keyboardType="decimal-pad"
          compact
        />
        <YesNoField
          label="Were any lamps hit?"
          value={value.lampsHit}
          onChange={(lampsHit) => onChange({ lampsHit })}
        />
        <YesNoField
          label="Was the horn sounded?"
          value={value.hornSounded}
          onChange={(hornSounded) => onChange({ hornSounded })}
        />
      </Section>

      <Section
        title="Responsibility"
        subtitle="Record who may have been responsible"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Was the driver to blame?"
          value={value.driverToBlame}
          onChange={(driverToBlame) => onChange({ driverToBlame })}
        />
        <YesNoField
          label="Was another person to blame?"
          value={value.otherPersonToBlame}
          onChange={(otherPersonToBlame) => onChange({ otherPersonToBlame })}
        />
        {value.otherPersonToBlame === true ? (
          <>
            <Input
              label="Other person's name"
              value={value.otherPersonName}
              onChangeText={(otherPersonName) => onChange({ otherPersonName })}
              autoCapitalize="words"
              compact
            />
            <Input
              label="Other person's address"
              value={value.otherPersonAddress}
              onChangeText={(otherPersonAddress) =>
                onChange({ otherPersonAddress })
              }
              autoCapitalize="words"
              compact
            />
            <Input
              label="Other person's phone"
              value={value.otherPersonPhone}
              onChangeText={(otherPersonPhone) =>
                onChange({ otherPersonPhone })
              }
              keyboardType="phone-pad"
              compact
            />
            <Input
              label="Other person's ID"
              value={value.otherPersonId}
              onChangeText={(otherPersonId) => onChange({ otherPersonId })}
              autoCapitalize="characters"
              compact
            />
          </>
        ) : null}
      </Section>

      <Section
        title="Police information"
        subtitle="Add details if the accident was reported to police"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Was the accident reported to police?"
          value={value.policeReported}
          onChange={(policeReported) => onChange({ policeReported })}
        />
        {value.policeReported === true ? (
          <>
            <Input
              label="Police station name"
              value={value.policeStationName}
              onChangeText={(policeStationName) =>
                onChange({ policeStationName })
              }
              autoCapitalize="words"
              compact
            />
            <Input
              label="Police station location"
              value={value.policeStationLocation}
              onChangeText={(policeStationLocation) =>
                onChange({ policeStationLocation })
              }
              autoCapitalize="words"
              compact
            />
            <YesNoField
              label="Was a statement signed?"
              value={value.policeSignedStatement}
              onChange={(policeSignedStatement) =>
                onChange({ policeSignedStatement })
              }
            />
            <Input
              label="Police evidence notes"
              value={value.policeEvidenceNotes}
              onChangeText={(policeEvidenceNotes) =>
                onChange({ policeEvidenceNotes })
              }
              placeholder="Add relevant information"
              multiline
              numberOfLines={3}
              autoCapitalize="sentences"
              compact
            />
          </>
        ) : null}
      </Section>
    </>
  );
}

export function DamageFields({
  value,
  onChange,
  hierarchy,
  hierarchyLoading,
  hierarchyError,
  onRetryHierarchy,
}) {
  const [vehicleMakes, setVehicleMakes] = useState([]);
  const [vehicleModels, setVehicleModels] = useState([]);
  const [vehicleCatalogLoading, setVehicleCatalogLoading] = useState(false);
  const [vehicleCatalogError, setVehicleCatalogError] = useState('');
  const [vehicleCatalogRetry, setVehicleCatalogRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setVehicleCatalogLoading(true);
    setVehicleCatalogError('');

    Promise.all([
      listCatalogItems('VEHICLE_MAKE'),
      listCatalogItems('VEHICLE_MODEL'),
    ])
      .then(([makes, models]) => {
        if (!cancelled) {
          setVehicleMakes(makes);
          setVehicleModels(models);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setVehicleMakes([]);
          setVehicleModels([]);
          setVehicleCatalogError(
            err?.message || 'Unable to load vehicle makes and models.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setVehicleCatalogLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [vehicleCatalogRetry]);

  useEffect(() => {
    if (vehicleCatalogLoading || vehicleCatalogError) {
      return;
    }

    let changed = false;
    const hydratedVehicles = value.thirdPartyVehicles.map((vehicle) => {
      const make =
        vehicleMakes.find((item) => item.id === vehicle.makeId) ||
        vehicleMakes.find(
          (item) =>
            item.name.trim().toLowerCase() ===
            vehicle.make.trim().toLowerCase(),
        );
      if (!make) {
        return vehicle;
      }

      const model =
        vehicleModels.find(
          (item) =>
            item.id === vehicle.modelId &&
            item.parentItemId === make.id,
        ) ||
        vehicleModels.find(
          (item) =>
            item.parentItemId === make.id &&
            item.name.trim().toLowerCase() ===
              vehicle.model.trim().toLowerCase(),
        );
      const nextVehicle = {
        ...vehicle,
        makeId: make.id,
        make: vehicle.make || make.name,
        modelId: model?.id || vehicle.modelId || '',
        model: vehicle.model || model?.name || '',
      };

      if (
        nextVehicle.makeId !== vehicle.makeId ||
        nextVehicle.make !== vehicle.make ||
        nextVehicle.modelId !== vehicle.modelId ||
        nextVehicle.model !== vehicle.model
      ) {
        changed = true;
      }
      return nextVehicle;
    });

    if (changed) {
      onChange({ thirdPartyVehicles: hydratedVehicles });
    }
  }, [
    onChange,
    value.thirdPartyVehicles,
    vehicleCatalogError,
    vehicleCatalogLoading,
    vehicleMakes,
    vehicleModels,
  ]);

  const updateVehicle = (index, updates) => {
    onChange({
      thirdPartyVehicles: value.thirdPartyVehicles.map((vehicle, currentIndex) =>
        currentIndex === index ? { ...vehicle, ...updates } : vehicle,
      ),
    });
  };

  const updateProperty = (index, updates) => {
    onChange({
      thirdPartyProperties: value.thirdPartyProperties.map((property, currentIndex) =>
        currentIndex === index ? { ...property, ...updates } : property,
      ),
    });
  };

  return (
    <>
      <Section
        title="Fleet vehicle damage"
        subtitle="Record any damage to the assigned vehicle"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Was the fleet vehicle damaged?"
          value={value.vehicleDamageAnswer}
          onChange={(vehicleDamageAnswer) => onChange({ vehicleDamageAnswer })}
        />
        {value.vehicleDamageAnswer === true ? (
          <>
            <Input
              label="Damage description"
              value={value.vehicleDamageStatement}
              onChangeText={(vehicleDamageStatement) =>
                onChange({ vehicleDamageStatement })
              }
              placeholder="Describe the damage"
              multiline
              numberOfLines={3}
              autoCapitalize="sentences"
              compact
            />
            <View style={styles.repeatableHeader}>
              <Text style={styles.fieldLabel}>Affected components</Text>
              <AddButton
                title="Add component"
                onPress={() =>
                  onChange({
                    vehicleComponents: [
                      ...value.vehicleComponents,
                      { vehicleComponentId: '', path: [] },
                    ],
                  })
                }
              />
            </View>
            {hierarchyLoading ? (
              <LoadingMessage message="Loading component hierarchy…" />
            ) : hierarchyError ? (
              <ErrorWithRetry
                message={hierarchyError}
                onRetry={onRetryHierarchy}
              />
            ) : hierarchy.length === 0 ? (
              <Text style={styles.inlineError}>
                No active vehicle components are available.
              </Text>
            ) : (
              value.vehicleComponents.map((selection, index) => (
                <View key={`vehicle-component-${index}`} style={styles.componentRow}>
                  <ComponentLevelSelect
                    value={selection.vehicleComponentId}
                    path={
                      selection.path?.length
                        ? selection.path
                        : getComponentPathById(
                            hierarchy,
                            selection.vehicleComponentId,
                          )
                    }
                    hierarchy={hierarchy}
                    label={`Affected component ${index + 1}`}
                    onChange={(vehicleComponentId, component, path) =>
                      onChange({
                        vehicleComponents: value.vehicleComponents.map(
                          (item, currentIndex) =>
                            currentIndex === index
                              ? {
                                  vehicleComponentId,
                                  path,
                                }
                              : item,
                        ),
                      })
                    }
                  />
                  <RemoveButton
                    title="Remove component"
                    onPress={() =>
                      onChange({
                        vehicleComponents: value.vehicleComponents.filter(
                          (_, currentIndex) => currentIndex !== index,
                        ),
                      })
                    }
                  />
                </View>
              ))
            )}
          </>
        ) : null}
      </Section>

      <Section
        title="Third-party vehicles"
        subtitle="Record other vehicles involved"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Were any other vehicles damaged?"
          value={value.thirdPartyVehiclesAnswer}
          onChange={(thirdPartyVehiclesAnswer) =>
            onChange({ thirdPartyVehiclesAnswer })
          }
        />
        {value.thirdPartyVehiclesAnswer === true ? (
          <>
            {value.thirdPartyVehicles.map((vehicle, index) => (
              <ThirdPartyVehicleCard
                key={`third-party-vehicle-${index}`}
                index={index}
                vehicle={vehicle}
                hierarchy={hierarchy}
                makes={vehicleMakes}
                models={vehicleModels}
                catalogLoading={vehicleCatalogLoading}
                catalogError={vehicleCatalogError}
                onRetryCatalog={() =>
                  setVehicleCatalogRetry((count) => count + 1)
                }
                onChange={(updates) => updateVehicle(index, updates)}
                onRemove={() =>
                  onChange({
                    thirdPartyVehicles: value.thirdPartyVehicles.filter(
                      (_, currentIndex) => currentIndex !== index,
                    ),
                  })
                }
              />
            ))}
            <AddButton
              title="Add third-party vehicle"
              onPress={() =>
                onChange({
                  thirdPartyVehicles: [
                    ...value.thirdPartyVehicles,
                    createThirdPartyVehicle(),
                  ],
                })
              }
            />
            {hierarchyLoading ? (
              <LoadingMessage message="Loading component hierarchy…" />
            ) : null}
            {hierarchyError ? (
              <ErrorWithRetry
                message={hierarchyError}
                onRetry={onRetryHierarchy}
              />
            ) : null}
          </>
        ) : null}
      </Section>

      <Section
        title="Third-party property damage"
        subtitle="Record damage to property other than vehicles"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Was third-party property damaged?"
          value={value.thirdPartyPropertyDamageAnswer}
          onChange={(thirdPartyPropertyDamageAnswer) =>
            onChange({ thirdPartyPropertyDamageAnswer })
          }
        />
        {value.thirdPartyPropertyDamageAnswer === true ? (
          <>
            {value.thirdPartyProperties.map((property, index) => (
              <ThirdPartyPropertyCard
                key={`third-party-property-${index}`}
                index={index}
                property={property}
                onChange={(updates) => updateProperty(index, updates)}
                onRemove={() =>
                  onChange({
                    thirdPartyProperties: value.thirdPartyProperties.filter(
                      (_, currentIndex) => currentIndex !== index,
                    ),
                  })
                }
              />
            ))}
            <AddButton
              title="Add property"
              onPress={() =>
                onChange({
                  thirdPartyProperties: [
                    ...value.thirdPartyProperties,
                    createThirdPartyProperty(),
                  ],
                })
              }
            />
          </>
        ) : null}
      </Section>
    </>
  );
}

export function PeopleEvidenceFields({ value, onChange }) {
  const updatePerson = (index, updates) => {
    onChange({
      injuredPersons: value.injuredPersons.map((person, currentIndex) =>
        currentIndex === index ? { ...person, ...updates } : person,
      ),
    });
  };

  const updateWitness = (index, updates) => {
    onChange({
      witnesses: value.witnesses.map((witness, currentIndex) =>
        currentIndex === index ? { ...witness, ...updates } : witness,
      ),
    });
  };

  return (
    <>
      <Section
        title="Injuries"
        subtitle="Tell us whether anyone was injured"
        style={styles.section}
        compactHeading
      >
        <YesNoField
          label="Was anyone injured?"
          value={value.injuriesAnswer}
          onChange={(injuriesAnswer) => onChange({ injuriesAnswer })}
        />
        {value.injuriesAnswer === true ? (
          <>
            {value.injuredPersons.map((person, index) => (
              <RecordCard
                key={`injured-person-${index}`}
                title={`Injured person ${index + 1}`}
                onRemove={() =>
                  onChange({
                    injuredPersons: value.injuredPersons.filter(
                      (_, currentIndex) => currentIndex !== index,
                    ),
                  })
                }
              >
                <Input
                  label="Name"
                  value={person.name}
                  onChangeText={(name) => updatePerson(index, { name })}
                  autoCapitalize="words"
                  compact
                />
                <Input
                  label="ID number"
                  value={person.idNumber}
                  onChangeText={(idNumber) =>
                    updatePerson(index, { idNumber })
                  }
                  autoCapitalize="characters"
                  compact
                />
                <Input
                  label="Phone"
                  value={person.phone}
                  onChangeText={(phone) => updatePerson(index, { phone })}
                  keyboardType="phone-pad"
                  compact
                />
                <Input
                  label="Address"
                  value={person.address}
                  onChangeText={(address) => updatePerson(index, { address })}
                  autoCapitalize="words"
                  compact
                />
                <OptionSelect
                  label="Role"
                  value={person.role}
                  options={PERSON_ROLES}
                  onChange={(role) => updatePerson(index, { role })}
                  placeholder="Select role"
                />
                <Input
                  label="Injury type"
                  value={person.injuryType}
                  onChangeText={(injuryType) =>
                    updatePerson(index, { injuryType })
                  }
                  placeholder="Describe the injury"
                  autoCapitalize="sentences"
                  compact
                />
              </RecordCard>
            ))}
            <AddButton
              title="Add injured person"
              onPress={() =>
                onChange({
                  injuredPersons: [
                    ...value.injuredPersons,
                    createInjuredPerson(),
                  ],
                })
              }
            />
          </>
        ) : null}
      </Section>

      <Section
        title="Witnesses"
        subtitle="Add people who witnessed the accident"
        style={styles.section}
        compactHeading
      >
        {value.witnesses.map((witness, index) => (
          <RecordCard
            key={`witness-${index}`}
            title={`Witness ${index + 1}`}
            onRemove={() =>
              onChange({
                witnesses: value.witnesses.filter(
                  (_, currentIndex) => currentIndex !== index,
                ),
              })
            }
          >
            <Input
              label="Name"
              value={witness.name}
              onChangeText={(name) => updateWitness(index, { name })}
              autoCapitalize="words"
              compact
            />
            <Input
              label="ID number"
              value={witness.idNumber}
              onChangeText={(idNumber) => updateWitness(index, { idNumber })}
              autoCapitalize="characters"
              compact
            />
            <Input
              label="Phone"
              value={witness.phone}
              onChangeText={(phone) => updateWitness(index, { phone })}
              keyboardType="phone-pad"
              compact
            />
            <Input
              label="Address"
              value={witness.address}
              onChangeText={(address) => updateWitness(index, { address })}
              autoCapitalize="words"
              compact
            />
            <OptionSelect
              label="Role"
              value={witness.role}
              options={PERSON_ROLES}
              onChange={(role) => updateWitness(index, { role })}
              placeholder="Select role (optional)"
            />
          </RecordCard>
        ))}
        <AddButton
          title="Add witness"
          onPress={() =>
            onChange({
              witnesses: [...value.witnesses, createWitness()],
            })
          }
        />
      </Section>

      <Section
        title="Comments and evidence"
        subtitle="Add any other useful information"
        style={styles.section}
        compactHeading
      >
        <Input
          label="General comments"
          value={value.generalComments}
          onChangeText={(generalComments) => onChange({ generalComments })}
          placeholder="Add general comments"
          multiline
          numberOfLines={3}
          autoCapitalize="sentences"
          compact
        />
        <Input
          label="Additional notes"
          value={value.additionalNotes}
          onChangeText={(additionalNotes) => onChange({ additionalNotes })}
          placeholder="Add any additional notes"
          multiline
          numberOfLines={3}
          autoCapitalize="sentences"
          compact
        />
        <View style={styles.infoPanel}>
          <Icon name="images-outline" size={18} color={colors.primary[700]} />
          <Text style={styles.infoText}>
            Photo attachments are unavailable until an upload integration is
            provided. No photos will be sent.
          </Text>
        </View>
      </Section>
    </>
  );
}

export function ReviewSection({
  title,
  children,
  onEdit,
  actionLabel = 'Edit',
}) {
  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <Text style={styles.reviewTitle}>{title}</Text>
        {onEdit ? (
          <Pressable
            accessibilityRole="button"
            onPress={onEdit}
            style={styles.editButton}
          >
            <Icon
              name={actionLabel === 'View' ? 'eye-outline' : 'create-outline'}
              size={16}
              color={colors.primary[700]}
            />
            <Text style={styles.editText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function ReviewValue({ label, value }) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return (
    <View style={styles.reviewValueRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{String(value)}</Text>
    </View>
  );
}

export function YesNoField({ label, value, onChange, required = false }) {
  return (
    <View style={styles.yesNoField}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <View style={styles.yesNoRow}>
        {[
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ].map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.yesNoButton, selected && styles.yesNoSelected]}
            >
              <Text
                style={[
                  styles.yesNoText,
                  selected && styles.yesNoTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SeverityChoice({ value, onChange }) {
  const options = [
    { value: 'MINOR', label: 'Minor' },
    { value: 'MODERATE', label: 'Moderate' },
    { value: 'MAJOR', label: 'Major' },
    { value: 'CRITICAL_TOTAL_LOSS', label: 'Critical total loss' },
  ];

  return (
    <OptionSelect
      label="Severity"
      value={value}
      options={options}
      onChange={onChange}
      placeholder="Select severity"
    />
  );
}

function OptionSelect({
  label,
  value,
  selectedLabel,
  options,
  onChange,
  placeholder = 'Select',
  loading = false,
  error = '',
  onRetry,
  disabled = false,
  style,
}) {
  const [expanded, setExpanded] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={[styles.selectContainer, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded, disabled }}
        disabled={disabled}
        onPress={() => setExpanded((current) => !current)}
        style={[styles.selectField, disabled && styles.selectFieldDisabled]}
      >
        <Text style={[styles.selectValue, !value && styles.placeholder]}>
          {selectedLabel || selected?.label || placeholder}
        </Text>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.slate[500]}
        />
      </Pressable>
      {expanded ? (
        <View style={styles.selectOptions}>
          {loading ? (
            <View style={styles.stateRow}>
              <ActivityIndicator size="small" color={colors.primary[600]} />
              <Text style={styles.helperText}>Loading options…</Text>
            </View>
          ) : error ? (
            <View style={styles.stateRow}>
              <Text style={styles.inlineError}>{error}</Text>
              {onRetry ? (
                <Pressable onPress={onRetry} style={styles.retryButton}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          ) : options.length === 0 ? (
            <Text style={styles.helperText}>No options are available.</Text>
          ) : (
            options.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    onChange(option.value);
                    setExpanded(false);
                  }}
                  style={[
                    styles.selectOption,
                    isSelected && styles.selectOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.selectOptionText,
                      isSelected && styles.selectOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      ) : null}
    </View>
  );
}

function VehicleSelectionModal({
  visible,
  vehicles,
  selectedVehicleId,
  onSelect,
  onClose,
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.vehicleModalOverlay} onPress={onClose}>
        <Pressable
          style={styles.vehicleModal}
          onPress={(event) => event.stopPropagation()}
        >
          <Text style={styles.modalTitle}>Select accident vehicle</Text>
          <Text style={styles.helperText}>
            Choose one of your active vehicle assignments.
          </Text>
          {vehicles.map((vehicle) => {
            const selected = vehicle.vehicleId === selectedVehicleId;
            return (
              <Pressable
                key={vehicle.vehicleId}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onSelect(vehicle.vehicleId)}
                style={[
                  styles.vehicleOption,
                  selected && styles.selectOptionSelected,
                ]}
              >
                <View style={styles.vehicleTextBlock}>
                  <Text style={styles.vehicleName}>
                    {[vehicle.make, vehicle.model].filter(Boolean).join(' ') ||
                      vehicle.vehicleName}
                  </Text>
                  <Text style={styles.vehiclePlate}>
                    {vehicle.plateNumber || 'Registration unavailable'}
                  </Text>
                  {vehicle.assignmentType ? (
                    <Text style={styles.assignmentType}>
                      {vehicle.assignmentType} ASSIGNMENT
                    </Text>
                  ) : null}
                </View>
                {selected ? (
                  <Icon
                    name="checkmark-circle"
                    size={20}
                    color={colors.primary[700]}
                  />
                ) : null}
              </Pressable>
            );
          })}
          <Pressable onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ThirdPartyVehicleCard({
  index,
  vehicle,
  hierarchy,
  makes,
  models,
  catalogLoading,
  catalogError,
  onRetryCatalog,
  onChange,
  onRemove,
}) {
  const availableModels = models.filter(
    (model) => model.parentItemId === vehicle.makeId,
  );

  const updateDamage = (damageIndex, updates) => {
    onChange({
      damages: vehicle.damages.map((damage, currentIndex) =>
        currentIndex === damageIndex ? { ...damage, ...updates } : damage,
      ),
    });
  };

  return (
    <RecordCard
      title={`Third-party vehicle ${index + 1}`}
      onRemove={onRemove}
      removeLabel="Remove vehicle"
    >
      <Input
        label="Owner name"
        value={vehicle.ownerName}
        onChangeText={(ownerName) => onChange({ ownerName })}
        autoCapitalize="words"
        compact
      />
      <Input
        label="Owner phone"
        value={vehicle.ownerPhone}
        onChangeText={(ownerPhone) => onChange({ ownerPhone })}
        keyboardType="phone-pad"
        compact
      />
      <Input
        label="Owner ID"
        value={vehicle.ownerId}
        onChangeText={(ownerId) => onChange({ ownerId })}
        autoCapitalize="characters"
        compact
      />
      <Input
        label="Owner address"
        value={vehicle.ownerAddress}
        onChangeText={(ownerAddress) => onChange({ ownerAddress })}
        autoCapitalize="words"
        compact
      />
      <View style={styles.twoColumn}>
        <OptionSelect
          label="Make"
          value={vehicle.makeId}
          options={makes.map((make) => ({
            value: make.id,
            label: make.name,
          }))}
          onChange={(makeId) => {
            const selectedMake = makes.find((make) => make.id === makeId);
            onChange({
              makeId,
              make: selectedMake?.name || '',
              modelId: '',
              model: '',
            });
          }}
          placeholder="Select make"
          loading={catalogLoading}
          error={catalogError}
          onRetry={onRetryCatalog}
          style={styles.columnInput}
        />
        <OptionSelect
          label="Model"
          value={vehicle.modelId}
          options={availableModels.map((model) => ({
            value: model.id,
            label: model.name,
          }))}
          onChange={(modelId) => {
            const selectedModel = availableModels.find(
              (model) => model.id === modelId,
            );
            onChange({
              modelId,
              model: selectedModel?.name || '',
            });
          }}
          placeholder={
            vehicle.makeId ? 'Select model' : 'Select make first'
          }
          loading={catalogLoading}
          error={catalogError}
          onRetry={onRetryCatalog}
          disabled={!vehicle.makeId}
          style={styles.columnInput}
        />
      </View>
      <Input
        label="Registration number"
        value={vehicle.registrationNumber}
        onChangeText={(registrationNumber) =>
          onChange({ registrationNumber })
        }
        autoCapitalize="characters"
        compact
      />
      <OptionSelect
        label="Damage severity"
        value={vehicle.severity}
        options={[
          { value: 'PARTIAL_DAMAGE', label: 'Partial damage' },
          { value: 'COMPLETE_DAMAGE', label: 'Complete damage' },
        ]}
        onChange={(severity) => onChange({ severity })}
        placeholder="Select damage severity"
      />
      <Input
        label="Additional notes"
        value={vehicle.additionalNotes}
        onChangeText={(additionalNotes) => onChange({ additionalNotes })}
        multiline
        numberOfLines={2}
        autoCapitalize="sentences"
        compact
      />

      <View style={styles.repeatableHeader}>
        <Text style={styles.fieldLabel}>Damaged components</Text>
        <AddButton
          title="Add damage area"
          onPress={() =>
            onChange({
              damages: [
                ...vehicle.damages,
                { level1ComponentId: '', level2ComponentIds: [] },
              ],
            })
          }
        />
      </View>
      {vehicle.damages.map((damage, damageIndex) => (
        <ThirdPartyDamageEntry
          key={`damage-${damageIndex}`}
          damage={damage}
          index={damageIndex}
          damages={vehicle.damages}
          hierarchy={hierarchy}
          onChange={(updates) => updateDamage(damageIndex, updates)}
          onRemove={() =>
            onChange({
              damages: vehicle.damages.filter(
                (_, currentIndex) => currentIndex !== damageIndex,
              ),
            })
          }
        />
      ))}
    </RecordCard>
  );
}

function ThirdPartyDamageEntry({
  damage,
  index,
  damages,
  hierarchy,
  onChange,
  onRemove,
}) {
  const rootOptions = getLevel1Options(hierarchy);
  const childOptions = getLevelOptions(
    hierarchy,
    { level1: damage.level1ComponentId },
    'level2',
  );
  const alreadyUsed = damages
    .filter((_, damageIndex) => damageIndex !== index)
    .map((entry) => entry.level1ComponentId)
    .filter(Boolean);

  const toggleChild = (componentId) => {
    const selected = damage.level2ComponentIds.includes(componentId);
    onChange({
      level2ComponentIds: selected
        ? damage.level2ComponentIds.filter((id) => id !== componentId)
        : [...damage.level2ComponentIds, componentId],
    });
  };

  return (
    <View style={styles.damageEntry}>
      <View style={styles.repeatableHeader}>
        <Text style={styles.damageEntryTitle}>Damage area {index + 1}</Text>
        <RemoveButton title="Remove damage area" onPress={onRemove} />
      </View>
      <Text style={styles.fieldLabel}>Level 1 component</Text>
      {rootOptions.map((component) => {
        const selected = component.id === damage.level1ComponentId;
        const used = alreadyUsed.includes(component.id);
        return (
          <Pressable
            key={component.id}
            disabled={used}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled: used }}
            onPress={() =>
              onChange({
                level1ComponentId: component.id,
                level2ComponentIds: [],
              })
            }
            style={[
              styles.componentOption,
              selected && styles.componentOptionSelected,
              used && styles.componentOptionDisabled,
            ]}
          >
            <Text
              style={[
                styles.componentOptionText,
                selected && styles.componentOptionTextSelected,
                used && styles.disabledText,
              ]}
            >
              {component.name || component.code}
              {used ? ' (already selected)' : ''}
            </Text>
          </Pressable>
        );
      })}
      {damage.level1ComponentId ? (
        <>
          <Text style={[styles.fieldLabel, styles.level2Label]}>
            Level 2 components (select all that apply)
          </Text>
          {childOptions.length === 0 ? (
            <Text style={styles.helperText}>
              No Level 2 components are available for this selection.
            </Text>
          ) : (
            <View style={styles.componentOptions}>
              {childOptions.map((component) => {
                const selected = damage.level2ComponentIds.includes(component.id);
                return (
                  <Pressable
                    key={component.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    onPress={() => toggleChild(component.id)}
                    style={[
                      styles.level2Option,
                      selected && styles.componentOptionSelected,
                    ]}
                  >
                    <Icon
                      name={
                        selected
                          ? 'checkbox'
                          : 'square-outline'
                      }
                      size={17}
                      color={
                        selected
                          ? colors.primary[700]
                          : colors.slate[500]
                      }
                    />
                    <Text
                      style={[
                        styles.componentOptionText,
                        selected && styles.componentOptionTextSelected,
                      ]}
                    >
                      {component.name || component.code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function ThirdPartyPropertyCard({ index, property, onChange, onRemove }) {
  const propertyTypes = [
    { value: 'BUILDING', label: 'Building' },
    { value: 'FENCE_WALL', label: 'Fence / wall' },
    { value: 'STREET_FURNITURE', label: 'Street furniture' },
    { value: 'CROP_LAND', label: 'Crop / land' },
    { value: 'OTHER', label: 'Other' },
  ];

  return (
    <RecordCard
      title={`Property ${index + 1}`}
      onRemove={onRemove}
      removeLabel="Remove property"
    >
      <OptionSelect
        label="Property type"
        value={property.propertyType}
        options={propertyTypes}
        onChange={(propertyType) => onChange({ propertyType })}
        placeholder="Select property type"
      />
      <Input
        label="Owner name"
        value={property.ownerName}
        onChangeText={(ownerName) => onChange({ ownerName })}
        autoCapitalize="words"
        compact
      />
      <Input
        label="Owner phone"
        value={property.ownerPhone}
        onChangeText={(ownerPhone) => onChange({ ownerPhone })}
        keyboardType="phone-pad"
        compact
      />
      <Input
        label="Owner ID"
        value={property.ownerId}
        onChangeText={(ownerId) => onChange({ ownerId })}
        autoCapitalize="characters"
        compact
      />
      <Input
        label="Owner address"
        value={property.ownerAddress}
        onChangeText={(ownerAddress) => onChange({ ownerAddress })}
        autoCapitalize="words"
        compact
      />
      <Input
        label="Description"
        value={property.description}
        onChangeText={(description) => onChange({ description })}
        placeholder="Describe the property and damage"
        multiline
        numberOfLines={3}
        autoCapitalize="sentences"
        compact
      />
    </RecordCard>
  );
}

function RecordCard({ title, onRemove, removeLabel = 'Remove', children }) {
  return (
    <View style={styles.recordCard}>
      <View style={styles.repeatableHeader}>
        <Text style={styles.recordTitle}>{title}</Text>
        <RemoveButton title={removeLabel} onPress={onRemove} />
      </View>
      {children}
    </View>
  );
}

function AddButton({ title, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.addButton}
    >
      <Icon name="add-circle-outline" size={18} color={colors.primary[700]} />
      <Text style={styles.addButtonText}>{title}</Text>
    </Pressable>
  );
}

function RemoveButton({ title, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={styles.removeButton}
    >
      <Icon name="trash-outline" size={16} color={colors.danger[600]} />
      <Text style={styles.removeText}>Remove</Text>
    </Pressable>
  );
}

function LoadingMessage({ message }) {
  return (
    <View style={styles.stateRow}>
      <ActivityIndicator size="small" color={colors.primary[600]} />
      <Text style={styles.helperText}>{message}</Text>
    </View>
  );
}

function ErrorWithRetry({ message, onRetry }) {
  return (
    <View style={styles.stateRow}>
      <Text style={styles.inlineError}>{message}</Text>
      <Pressable onPress={onRetry} style={styles.retryButton}>
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

export const PERSON_ROLES = [
  { value: 'PASSENGER', label: 'Passenger' },
  { value: 'THIRD_PARTY', label: 'Third party' },
];

export const PROPERTY_TYPES = [
  { value: 'BUILDING', label: 'Building' },
  { value: 'FENCE_WALL', label: 'Fence / wall' },
  { value: 'STREET_FURNITURE', label: 'Street furniture' },
  { value: 'CROP_LAND', label: 'Crop / land' },
  { value: 'OTHER', label: 'Other' },
];

export function createThirdPartyVehicle() {
  return {
    ownerName: '',
    ownerPhone: '',
    ownerId: '',
    ownerAddress: '',
    makeId: '',
    make: '',
    modelId: '',
    model: '',
    registrationNumber: '',
    severity: '',
    additionalNotes: '',
    damages: [],
  };
}

export function createThirdPartyProperty() {
  return {
    propertyType: '',
    ownerName: '',
    ownerPhone: '',
    ownerId: '',
    ownerAddress: '',
    description: '',
  };
}

export function createInjuredPerson() {
  return {
    name: '',
    idNumber: '',
    phone: '',
    address: '',
    role: '',
    injuryType: '',
  };
}

export function createWitness() {
  return {
    name: '',
    idNumber: '',
    phone: '',
    address: '',
    role: '',
  };
}

const styles = StyleSheet.create({
  section: {
    marginTop: 0,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.slate[800],
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  helperText: {
    ...typography.caption,
    color: colors.slate[600],
  },
  inlineError: {
    ...typography.caption,
    color: colors.danger[600],
    flex: 1,
  },
  required: {
    color: colors.danger[600],
  },
  vehicleField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  vehicleTextBlock: {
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
  vehicleChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vehicleChangeText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  switchTextBlock: {
    flex: 1,
  },
  infoText: {
    ...typography.caption,
    color: colors.slate[600],
    lineHeight: 18,
  },
  selectContainer: {
    marginBottom: spacing.lg,
  },
  selectField: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.slate[300],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  selectValue: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  placeholder: {
    color: colors.slate[400],
  },
  selectOptions: {
    marginTop: spacing.xs,
    padding: spacing.xs,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 10,
    backgroundColor: colors.slate[50],
  },
  selectOption: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  selectOptionSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  selectOptionText: {
    ...typography.bodySmall,
    color: colors.slate[700],
  },
  selectOptionTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  retryButton: {
    padding: spacing.xs,
  },
  retryText: {
    ...typography.caption,
    color: colors.primary[700],
    fontWeight: '700',
  },
  yesNoField: {
    marginBottom: spacing.lg,
  },
  yesNoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  yesNoButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.slate[300],
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  yesNoSelected: {
    borderColor: colors.primary[600],
    backgroundColor: colors.primary[50],
  },
  yesNoText: {
    ...typography.bodySmall,
    color: colors.slate[700],
  },
  yesNoTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
  twoColumn: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  columnInput: {
    flex: 1,
  },
  repeatableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  componentRow: {
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 10,
    backgroundColor: colors.slate[50],
  },
  componentOption: {
    minHeight: 40,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  componentOptionSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  componentOptionDisabled: {
    opacity: 0.45,
  },
  componentOptionText: {
    ...typography.caption,
    color: colors.slate[700],
  },
  componentOptionTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
  disabledText: {
    color: colors.slate[500],
  },
  level2Label: {
    marginTop: spacing.sm,
  },
  componentOptions: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  level2Option: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  damageEntry: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 10,
    backgroundColor: colors.slate[50],
  },
  damageEntryTitle: {
    ...typography.bodySmall,
    color: colors.slate[800],
    fontWeight: '700',
  },
  recordCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  recordTitle: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
  },
  addButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary[300],
    borderRadius: 10,
    backgroundColor: colors.primary[50],
  },
  addButtonText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  removeButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  removeText: {
    ...typography.caption,
    color: colors.danger[600],
    fontWeight: '700',
  },
  infoPanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.primary[50],
  },
  vehicleModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  vehicleModal: {
    maxHeight: '80%',
    padding: spacing.lg,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.slate[900],
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.slate[100],
  },
  cancelText: {
    ...typography.label,
    color: colors.slate[700],
  },
  reviewCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  reviewTitle: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
  },
  editButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  editText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  reviewValueRow: {
    paddingVertical: spacing.xs,
  },
  reviewLabel: {
    ...typography.caption,
    color: colors.slate[500],
    fontWeight: '700',
  },
  reviewValue: {
    ...typography.bodySmall,
    color: colors.slate[800],
    marginTop: 2,
  },
});
