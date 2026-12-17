import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertBanner,
  Button,
  LoadingSpinner,
  Screen,
  ScreenHeader,
} from '../../components/common';
import { getDriverOverview } from '../../services/driverService';
import {
  getAccident,
  reportAccident,
  saveAccidentCircumstances,
  saveAccidentDamage,
  saveAccidentPeople,
  updateAccident,
  updateAccidentCircumstances,
  updateAccidentDamage,
  updateAccidentPeople,
  submitDriverAccident,
} from '../../services/accidentService';
import { loadVehicleComponentSelectorData } from '../../services/vehicleComponentService';
import { getComponentPathById } from '../issues/utils/vehicleComponentTreeHelpers';
import { getApiError } from '../../utils/api/error';
import { dateToIsoDateTime, getNowDate } from '../../utils/format/dateTime';
import { formatDateTime } from '../../utils/format/date';
import { colors, spacing, typography } from '../../theme';
import ReportAccidentIntroCard from './components/ReportAccidentIntroCard';
import {
  BasicInformationFields,
  CircumstancesFields,
  DamageFields,
  PeopleEvidenceFields,
  ReviewSection,
  ReviewValue,
  createInjuredPerson,
  createThirdPartyProperty,
  createThirdPartyVehicle,
  createWitness,
} from './components/AccidentReportWizardFields';

const STEP_DETAILS = [
  {
    title: 'Basic Information',
    description: 'Tell us when and where the accident happened.',
  },
  {
    title: 'Accident Circumstances',
    description: 'Describe vehicle use, events, responsibility and police details.',
  },
  {
    title: 'Damage Details',
    description: 'Record damage to the fleet vehicle and third parties.',
  },
  {
    title: 'People & Evidence',
    description: 'Record injuries, witnesses and any additional notes.',
  },
];

const INITIAL_BASIC = {
  vehicleId: '',
  incidentDate: getNowDate(),
  location: '',
  description: '',
  severity: '',
  accidentType: '',
  vehicleAtDifferentLocation: false,
  vehicleCurrentLocation: '',
};

const INITIAL_CIRCUMSTANCES = {
  vehiclePurpose: '',
  hadPermission: null,
  goodsCarried: null,
  unloadedWeight: '',
  carryingCapacity: '',
  weightOfLoad: '',
  vehicleSpeed: '',
  lampsHit: null,
  hornSounded: null,
  driverToBlame: null,
  otherPersonToBlame: null,
  otherPersonName: '',
  otherPersonAddress: '',
  otherPersonPhone: '',
  otherPersonId: '',
  policeReported: null,
  policeStationName: '',
  policeStationLocation: '',
  policeSignedStatement: null,
  policeEvidenceNotes: '',
};

const INITIAL_DAMAGE = {
  vehicleDamageAnswer: null,
  vehicleDamageStatement: '',
  vehicleComponents: [],
  thirdPartyVehiclesAnswer: null,
  thirdPartyVehicles: [],
  thirdPartyPropertyDamageAnswer: null,
  thirdPartyProperties: [],
};

const INITIAL_PEOPLE = {
  injuriesAnswer: null,
  injuredPersons: [],
  witnesses: [],
  generalComments: '',
  additionalNotes: '',
  photos: []
};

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
        assignmentType: assignment.assignmentType ?? '',
      });
    }
  });

  return Array.from(uniqueVehicles.values());
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function toNumberOrNull(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  return Number(value);
}

function isNonNegativeNumberOrEmpty(value) {
  if (value === '' || value === null || value === undefined) {
    return true;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0;
}

function isValidPhone(value) {
  if (!value?.trim()) {
    return true;
  }
  const digits = value.replace(/\D/g, '');
  return /^\+?[\d\s()-]+$/.test(value.trim()) && digits.length >= 7 && digits.length <= 15;
}

function buildBasicPayload(basic) {
  return {
    vehicleId: basic.vehicleId,
    incidentDate: dateToIsoDateTime(basic.incidentDate),
    location: clean(basic.location),
    description: clean(basic.description),
    severity: basic.severity,
    accidentType: basic.accidentType,
    vehicleCurrentLocation: basic.vehicleAtDifferentLocation
      ? clean(basic.vehicleCurrentLocation)
      : clean(basic.location),
  };
}

function basicSignature(basic) {
  return JSON.stringify(buildBasicPayload(basic));
}

function validateBasic(basic) {
  if (
    !basic.vehicleId ||
    !dateToIsoDateTime(basic.incidentDate) ||
    !basic.location.trim() ||
    !basic.description.trim() ||
    !basic.severity ||
    !basic.accidentType ||
    (basic.vehicleAtDifferentLocation && !basic.vehicleCurrentLocation.trim())
  ) {
    return 'Complete the required vehicle and incident details to continue.';
  }

  return '';
}

function asText(value) {
  return value === null || value === undefined ? '' : String(value);
}

function mapCircumstances(section = {}) {
  return {
    ...INITIAL_CIRCUMSTANCES,
    vehiclePurpose: asText(section.vehiclePurpose),
    hadPermission: section.hadPermission ?? null,
    goodsCarried: section.goodsCarried ?? null,
    unloadedWeight: asText(section.unloadedWeight),
    carryingCapacity: asText(section.carryingCapacity),
    weightOfLoad: asText(section.weightOfLoad),
    vehicleSpeed: asText(section.vehicleSpeed),
    lampsHit: section.lampsHit ?? null,
    hornSounded: section.hornSounded ?? null,
    driverToBlame: section.driverToBlame ?? null,
    otherPersonToBlame: section.otherPersonToBlame ?? null,
    otherPersonName: asText(section.otherPersonName),
    otherPersonAddress: asText(section.otherPersonAddress),
    otherPersonPhone: asText(section.otherPersonPhone),
    otherPersonId: asText(section.otherPersonId),
    policeReported: section.policeReported ?? null,
    policeStationName: asText(section.policeStationName),
    policeStationLocation: asText(section.policeStationLocation),
    policeSignedStatement: section.policeSignedStatement ?? null,
    policeEvidenceNotes: asText(section.policeEvidenceNotes),
  };
}

function mapDamage(section = {}) {
  const componentIds = Array.isArray(section.vehicleComponentIds)
    ? section.vehicleComponentIds
    : [];
  const vehicleComponents = Array.isArray(section.vehicleComponents)
    ? section.vehicleComponents
    : componentIds.map((id) => ({ vehicleComponentId: id }));

  return {
    ...INITIAL_DAMAGE,
    vehicleDamageAnswer: section.vehicleDamageAnswer ?? null,
    vehicleDamageStatement: asText(section.vehicleDamageStatement),
    vehicleComponents: vehicleComponents.map((component) => ({
      vehicleComponentId:
        typeof component === 'string'
          ? component
          : component?.vehicleComponentId || component?.id || '',
      path: Array.isArray(component?.path) ? component.path : [],
    })),
    thirdPartyVehiclesAnswer: section.thirdPartyVehiclesAnswer ?? null,
    thirdPartyVehicles: Array.isArray(section.thirdPartyVehicles)
      ? section.thirdPartyVehicles.map((vehicle) => ({
        ...createThirdPartyVehicle(),
        ...vehicle,
        makeId: vehicle.makeId || '',
        make: asText(vehicle.make),
        modelId: vehicle.modelId || '',
        model: asText(vehicle.model),
        damages: Array.isArray(vehicle.damages)
          ? vehicle.damages.map((damage) => ({
            level1ComponentId: damage.level1ComponentId || '',
            level2ComponentIds: Array.isArray(
              damage.level2ComponentIds,
            )
              ? damage.level2ComponentIds
              : [],
          }))
          : [],
      }))
      : [],
    thirdPartyPropertyDamageAnswer:
      section.thirdPartyPropertyDamageAnswer ?? null,
    thirdPartyProperties: Array.isArray(section.thirdPartyProperties)
      ? section.thirdPartyProperties.map((property) => ({
        ...createThirdPartyProperty(),
        ...property,
      }))
      : [],
  };
}

function mapPeople(section = {}) {
  return {
    ...INITIAL_PEOPLE,
    injuriesAnswer: section.injuriesAnswer ?? null,
    injuredPersons: Array.isArray(section.injuredPersons)
      ? section.injuredPersons.map((person) => ({
        ...createInjuredPerson(),
        ...person,
        name: asText(person.name),
        idNumber: asText(person.idNumber),
        phone: asText(person.phone),
        address: asText(person.address),
        role: person.role || '',
        injuryType: asText(person.injuryType),
      }))
      : [],
    witnesses: Array.isArray(section.witnesses)
      ? section.witnesses.map((witness) => ({
        ...createWitness(),
        ...witness,
        name: asText(witness.name),
        idNumber: asText(witness.idNumber),
        phone: asText(witness.phone),
        address: asText(witness.address),
        role: witness.role || '',
      }))
      : [],
    generalComments: asText(section.generalComments),
    additionalNotes: asText(section.additionalNotes),
    photos: Array.isArray(section.photos) ? section.photos : [],
  };
}

function validateCircumstances(value) {
  const requiredBooleans = [
    value.hadPermission,
    value.goodsCarried,
    value.lampsHit,
    value.hornSounded,
    value.driverToBlame,
    value.otherPersonToBlame,
    value.policeReported,
  ];
  if (!value.vehiclePurpose.trim() || requiredBooleans.some((answer) => answer === null)) {
    return 'Complete the vehicle purpose and answer each yes/no question.';
  }

  if (
    !isNonNegativeNumberOrEmpty(value.vehicleSpeed) ||
    (value.goodsCarried === true &&
      [value.unloadedWeight, value.carryingCapacity, value.weightOfLoad].some(
        (weight) => !weight.trim() || !isNonNegativeNumberOrEmpty(weight),
      ))
  ) {
    return 'Enter valid, non-negative values for speed and load weights.';
  }

  if (value.otherPersonToBlame === true) {
    if (!value.otherPersonName.trim()) {
      return 'Enter the other person’s name.';
    }
    if (!isValidPhone(value.otherPersonPhone)) {
      return 'Enter a valid phone number for the other person.';
    }
  }

  if (value.policeReported === true) {
    if (!value.policeStationName.trim() || !value.policeStationLocation.trim()) {
      return 'Enter the police station name and location.';
    }
    if (value.policeSignedStatement === null) {
      return 'Please indicate whether a police statement was signed.';
    }
  }

  return '';
}

function validateDamage(value) {
  if (
    value.vehicleDamageAnswer === null ||
    value.thirdPartyVehiclesAnswer === null ||
    value.thirdPartyPropertyDamageAnswer === null
  ) {
    return 'Answer each damage question before continuing.';
  }

  if (value.vehicleDamageAnswer === true) {
    if (!value.vehicleDamageStatement.trim()) {
      return 'Describe the damage to the fleet vehicle.';
    }
    if (
      value.vehicleComponents.length === 0 ||
      value.vehicleComponents.some((component) => !component.vehicleComponentId)
    ) {
      return 'Select at least one affected fleet vehicle component or remove the empty component row.';
    }
  }

  if (value.thirdPartyVehiclesAnswer === true) {
    if (value.thirdPartyVehicles.length === 0) {
      return 'Add at least one third-party vehicle or change the answer to No.';
    }
    for (const vehicle of value.thirdPartyVehicles) {
      if (!vehicle.makeId || !vehicle.modelId) {
        return 'Select a make and model for each third-party vehicle.';
      }
      if (!vehicle.severity) {
        return 'Select damage severity for each third-party vehicle.';
      }
      if (!isValidPhone(vehicle.ownerPhone)) {
        return 'Enter a valid owner phone number for each third-party vehicle.';
      }
      const selectedRoots = vehicle.damages
        .map((damage) => damage.level1ComponentId)
        .filter(Boolean);
      if (new Set(selectedRoots).size !== selectedRoots.length) {
        return 'Each Level 1 component can only be used once per third-party vehicle.';
      }
      if (
        vehicle.damages.some(
          (damage) =>
            !damage.level1ComponentId ||
            damage.level2ComponentIds.length === 0,
        )
      ) {
        return 'Complete or remove each third-party damage area, including at least one Level 2 component.';
      }
    }
  }

  if (value.thirdPartyPropertyDamageAnswer === true) {
    if (value.thirdPartyProperties.length === 0) {
      return 'Add at least one damaged property or change the answer to No.';
    }
    const incompleteProperty = value.thirdPartyProperties.some(
      (property) =>
        !property.propertyType ||
        !property.ownerName.trim() ||
        !property.description.trim() ||
        !isValidPhone(property.ownerPhone),
    );
    if (incompleteProperty) {
      return 'Complete the required property type, owner name, description, and valid phone details.';
    }
  }

  return '';
}

function validatePeople(value) {
  if (value.injuriesAnswer === null) {
    return 'Please indicate whether anyone was injured.';
  }

  if (value.injuriesAnswer === true) {
    if (value.injuredPersons.length === 0) {
      return 'Add at least one injured person or change the answer to No.';
    }
    const invalidPerson = value.injuredPersons.some(
      (person) =>
        !person.role ||
        !person.injuryType.trim() ||
        !isValidPhone(person.phone),
    );
    if (invalidPerson) {
      return 'Complete the role and injury type for each injured person, and check phone numbers.';
    }
  }

  if (value.witnesses.some((witness) => !isValidPhone(witness.phone))) {
    return 'Enter valid phone numbers for witnesses.';
  }

  return '';
}

function buildCircumstancesPayload(value) {
  return {
    vehiclePurpose: clean(value.vehiclePurpose),
    hadPermission: value.hadPermission,
    goodsCarried: value.goodsCarried,
    unloadedWeight:
      value.goodsCarried === true ? toNumberOrNull(value.unloadedWeight) : null,
    carryingCapacity:
      value.goodsCarried === true ? toNumberOrNull(value.carryingCapacity) : null,
    weightOfLoad:
      value.goodsCarried === true ? toNumberOrNull(value.weightOfLoad) : null,
    vehicleSpeed: toNumberOrNull(value.vehicleSpeed),
    lampsHit: value.lampsHit,
    hornSounded: value.hornSounded,
    driverToBlame: value.driverToBlame,
    otherPersonToBlame: value.otherPersonToBlame,
    otherPersonName: value.otherPersonToBlame ? clean(value.otherPersonName) : '',
    otherPersonAddress: value.otherPersonToBlame
      ? clean(value.otherPersonAddress)
      : '',
    otherPersonPhone: value.otherPersonToBlame
      ? clean(value.otherPersonPhone)
      : '',
    otherPersonId: value.otherPersonToBlame ? clean(value.otherPersonId) : '',
    policeReported: value.policeReported,
    policeStationName: value.policeReported
      ? clean(value.policeStationName)
      : '',
    policeStationLocation: value.policeReported
      ? clean(value.policeStationLocation)
      : '',
    policeSignedStatement:
      value.policeReported === true ? value.policeSignedStatement : null,
    policeEvidenceNotes: value.policeReported
      ? clean(value.policeEvidenceNotes)
      : '',
  };
}

function buildDamagePayload(value) {
  return {
    vehicleDamageAnswer: value.vehicleDamageAnswer,
    vehicleDamageStatement:
      value.vehicleDamageAnswer === true
        ? clean(value.vehicleDamageStatement)
        : '',
    vehicleComponentIds:
      value.vehicleDamageAnswer === true
        ? value.vehicleComponents.map((item) => item.vehicleComponentId)
        : [],
    thirdPartyVehiclesAnswer: value.thirdPartyVehiclesAnswer,
    thirdPartyVehicles:
      value.thirdPartyVehiclesAnswer === true
        ? value.thirdPartyVehicles.map((vehicle) => ({
          ownerName: clean(vehicle.ownerName),
          ownerPhone: clean(vehicle.ownerPhone),
          ownerId: clean(vehicle.ownerId),
          ownerAddress: clean(vehicle.ownerAddress),
          makeId: vehicle.makeId,
          make: clean(vehicle.make),
          modelId: vehicle.modelId,
          model: clean(vehicle.model),
          registrationNumber: clean(vehicle.registrationNumber),
          severity: vehicle.severity,
          additionalNotes: clean(vehicle.additionalNotes),
          damages: vehicle.damages.map((damage) => ({
            level1ComponentId: damage.level1ComponentId,
            level2ComponentIds: damage.level2ComponentIds,
          })),
        }))
        : [],
    thirdPartyPropertyDamageAnswer: value.thirdPartyPropertyDamageAnswer,
    thirdPartyProperties:
      value.thirdPartyPropertyDamageAnswer === true
        ? value.thirdPartyProperties.map((property) => ({
          propertyType: property.propertyType,
          ownerName: clean(property.ownerName),
          ownerPhone: clean(property.ownerPhone),
          ownerId: clean(property.ownerId),
          ownerAddress: clean(property.ownerAddress),
          description: clean(property.description),
        }))
        : [],
  };
}

function buildPeoplePayload(value) {
  return {
    injuriesAnswer: value.injuriesAnswer,
    injuredPersons:
      value.injuriesAnswer === true
        ? value.injuredPersons.map((person) => ({
          name: clean(person.name),
          idNumber: clean(person.idNumber),
          phone: clean(person.phone),
          address: clean(person.address),
          role: person.role,
          injuryType: clean(person.injuryType),
        }))
        : [],
    witnesses: value.witnesses.map((witness) => ({
      name: clean(witness.name),
      idNumber: clean(witness.idNumber),
      phone: clean(witness.phone),
      address: clean(witness.address),
      role: witness.role || null,
    })),
    generalComments: clean(value.generalComments),
    additionalNotes: clean(value.additionalNotes),
    photos: [],
  };
}

export default function ReportAccidentScreen({ navigation, route }) {
  const existingAccidentId = route?.params?.accidentId ?? null;
  const [vehicles, setVehicles] = useState([]);
  const [basic, setBasic] = useState(() => ({
    ...INITIAL_BASIC,
    incidentDate: getNowDate(),
  }));
  const [circumstances, setCircumstances] = useState(INITIAL_CIRCUMSTANCES);
  const [damage, setDamage] = useState(INITIAL_DAMAGE);
  const [people, setPeople] = useState(INITIAL_PEOPLE);
  const [step, setStep] = useState(1);
  const [isReview, setIsReview] = useState(false);
  const [accidentId, setAccidentId] = useState(existingAccidentId);
  const [caseNumber, setCaseNumber] = useState('');
  const [accidentStatus, setAccidentStatus] = useState('');
  const [savedSignature, setSavedSignature] = useState('');
  const [savedSteps, setSavedSteps] = useState({});
  const [dirtySteps, setDirtySteps] = useState({});
  const [editingFromReview, setEditingFromReview] = useState(false);
  const [viewingReportedSection, setViewingReportedSection] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [componentHierarchy, setComponentHierarchy] = useState([]);
  const [componentLoading, setComponentLoading] = useState(false);
  const [componentError, setComponentError] = useState('');
  const [componentRetry, setComponentRetry] = useState(0);
  const [savedNotice, setSavedNotice] = useState('');
  const scrollRef = useRef(null);
  const requestInFlight = useRef(false);
  const submitConfirmationOpen = useRef(false);
  const submitInFlight = useRef(false);

  const selectedVehicle = vehicles.find(
    (vehicle) => vehicle.vehicleId === basic.vehicleId,
  );
  const basicEditedAfterSave =
    Boolean(savedSignature) && basicSignature(basic) !== savedSignature;
  const isReported = accidentStatus.toUpperCase() === 'REPORTED';

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    setAccidentId(existingAccidentId);
    setCaseNumber('');
    setAccidentStatus('');
    setSavedSignature('');
    setSavedSteps({});
    setDirtySteps({});
    setEditingFromReview(false);
    setViewingReportedSection(false);
    setIsReview(false);
    setStep(1);
    setBasic({ ...INITIAL_BASIC, incidentDate: getNowDate() });
    setCircumstances(INITIAL_CIRCUMSTANCES);
    setDamage(INITIAL_DAMAGE);
    setPeople(INITIAL_PEOPLE);

    const loadScreenData = async () => {
      try {
        const overview = await getDriverOverview();
        if (!mounted) {
          return;
        }

        const availableVehicles = getAssignedVehicles(overview);
        const primaryVehicleId = overview?.primaryAssignment?.active
          ? overview.primaryAssignment.vehicleId
          : null;
        const defaultVehicleId =
          availableVehicles.find(
            (vehicle) => vehicle.vehicleId === primaryVehicleId,
          )?.vehicleId ??
          availableVehicles[0]?.vehicleId ??
          '';

        setVehicles(availableVehicles);

        if (!existingAccidentId) {
          setBasic((current) => ({
            ...current,
            vehicleId: current.vehicleId || defaultVehicleId,
          }));
          return;
        }

        const existingAccident = await getAccident(existingAccidentId);

        if (!mounted) {
          return;
        }

        const accident = existingAccident?.accident || {};
        const basics = existingAccident?.basics || {};
        const circumstancesSection = existingAccident?.circumstances;
        const damageSection = existingAccident?.damage;
        const peopleSection = existingAccident?.people;

        const incidentDate = basics.incidentDate || accident.incidentDate
          ? new Date(basics.incidentDate || accident.incidentDate)
          : getNowDate();

        const loadedBasic = {
          vehicleId:
            basics.vehicleId ||
            accident.vehicleId ||
            accident.vehicle?.id ||
            '',
          incidentDate: Number.isNaN(incidentDate.getTime())
            ? getNowDate()
            : incidentDate,

          location: basics.location || accident.location || '',
          description: basics.description || accident.description || '',
          severity: basics.severity || accident.severity || '',
          accidentType: basics.accidentType || accident.accidentType || '',

          vehicleAtDifferentLocation: Boolean(
            (basics.vehicleCurrentLocation || accident.vehicleCurrentLocation) &&
            (basics.vehicleCurrentLocation || accident.vehicleCurrentLocation) !==
            (basics.location || accident.location),
          ),

          vehicleCurrentLocation:
            basics.vehicleCurrentLocation ||
            accident.vehicleCurrentLocation ||
            basics.location ||
            accident.location ||
            '',
        };

        setAccidentId(accident.id || existingAccident.id || existingAccidentId);
        setCaseNumber(accident.caseNumber || existingAccident.caseNumber || '');
        setAccidentStatus(accident.status || existingAccident.status || '');
        setBasic(loadedBasic);
        setSavedSignature(basicSignature(loadedBasic));

        const steps = {
          1: existingAccident?.basics != null,
          2: circumstancesSection != null,
          3: damageSection != null,
          4: peopleSection != null,
        };

        setSavedSteps(steps);
        setDirtySteps({});
        setCircumstances(mapCircumstances(circumstancesSection || {}));
        setDamage(mapDamage(damageSection || {}));
        setPeople(mapPeople(peopleSection || {}));

        const firstIncompleteStep = [1, 2, 3, 4].find(
          (stepNumber) => !steps[stepNumber],
        );
        if (firstIncompleteStep && !(
          (accident.status || existingAccident.status || '').toUpperCase() ===
          'REPORTED'
        )) {
          setStep(firstIncompleteStep);
          setIsReview(false);
        } else {
          setIsReview(true);
        }

        const vehicleId =
          loadedBasic.vehicleId || accident.vehicle?.id || accident.vehicleId;
        const existingVehicle = accident.vehicle;
        if (
          vehicleId &&
          !availableVehicles.some((vehicle) => vehicle.vehicleId === vehicleId)
        ) {
          const vehicleName =
            existingVehicle?.vehicleName ||
            [existingVehicle?.make, existingVehicle?.model]
              .filter(Boolean)
              .join(' ') ||
            'Vehicle';
          setVehicles([
            ...availableVehicles,
            {
              vehicleId,
              vehicleName,
              plateNumber: existingVehicle?.plateNumber || '',
              make: existingVehicle?.make || '',
              model: existingVehicle?.model || '',
              assignmentType: '',
            },
          ]);
        }

        setSavedNotice('Existing accident report opened');
      } catch (err) {
        if (mounted) {
          setError(getApiError(err));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadScreenData();

    return () => {
      mounted = false;
    };
  }, [existingAccidentId]);

  useEffect(() => {
    if (step !== 3 || isReview) {
      return undefined;
    }

    let mounted = true;
    setComponentLoading(true);
    setComponentError('');
    loadVehicleComponentSelectorData({ activeOnly: true })
      .then(({ hierarchy }) => {
        if (mounted) {
          setComponentHierarchy(hierarchy);
        }
      })
      .catch((err) => {
        if (mounted) {
          setComponentHierarchy([]);
          setComponentError(getApiError(err));
        }
      })
      .finally(() => {
        if (mounted) {
          setComponentLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [step, isReview, componentRetry]);

  const stepError = useMemo(() => {
    const sectionUnchanged =
      savedSteps[step] === true &&
      !dirtySteps[step] &&
      !(step === 1 && basicEditedAfterSave);
    if (sectionUnchanged) {
      return '';
    }

    if (step === 1) {
      return validateBasic(basic);
    }
    if (step === 2) {
      return validateCircumstances(circumstances);
    }
    if (step === 3) {
      return validateDamage(damage);
    }
    return validatePeople(people);
  }, [
    step,
    basic,
    circumstances,
    damage,
    people,
    savedSteps,
    dirtySteps,
    basicEditedAfterSave,
  ]);

  const canContinue = !stepError && !saving;
  const currentStepSaved =
    savedSteps[step] === true &&
    !dirtySteps[step] &&
    !(step === 1 && basicEditedAfterSave);

  useEffect(() => {
    if (!savedNotice) {
      return undefined;
    }

    const timeout = setTimeout(() => setSavedNotice(''), 3500);
    return () => clearTimeout(timeout);
  }, [savedNotice]);

  const showError = (message) => {
    setError(message);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  const updateBasic = (updates) => {
    if (isReported) {
      return;
    }
    setBasic((current) => ({ ...current, ...updates }));
    setDirtySteps((current) => ({ ...current, 1: true }));
    setError('');
  };

  const updateCircumstances = (updates) => {
    if (isReported) {
      return;
    }
    setCircumstances((current) => ({ ...current, ...updates }));
    setDirtySteps((current) => ({ ...current, 2: true }));
    setError('');
  };

  const updateDamage = (updates) => {
    if (isReported) {
      return;
    }
    setDamage((current) => ({ ...current, ...updates }));
    setDirtySteps((current) => ({ ...current, 3: true }));
    setError('');
  };

  const updatePeople = (updates) => {
    if (isReported) {
      return;
    }
    setPeople((current) => ({ ...current, ...updates }));
    setDirtySteps((current) => ({ ...current, 4: true }));
    setError('');
  };

  const handleContinue = async () => {
    if (isReported || !canContinue || requestInFlight.current) {
      return;
    }

    requestInFlight.current = true;
    setSaving(true);
    setError('');

    try {
      let didSave = false;

      if (step === 1) {
        const payload = buildBasicPayload(basic);
        if (!accidentId) {
          const result = await reportAccident(payload);
          if (!result?.id) {
            throw new Error(
              'The accident was created but the server did not return an accident ID.',
            );
          }
          setAccidentId(result.id);
          setCaseNumber(result.caseNumber ?? '');
          setAccidentStatus(result.status || '');
          didSave = true;
        } else if (!savedSteps[1] || dirtySteps[1] || basicEditedAfterSave) {
          await updateAccident(accidentId, payload);
          didSave = true;
        }
        if (didSave) {
          setSavedSignature(basicSignature(basic));
          setSavedSteps((current) => ({ ...current, 1: true }));
          setDirtySteps((current) => ({ ...current, 1: false }));
          setSavedNotice('Basic information saved');
        }
      } else if (step === 2) {
        if (!accidentId) {
          throw new Error('Create the accident before saving its circumstances.');
        }
        if (!savedSteps[2] || dirtySteps[2]) {
          const payload = buildCircumstancesPayload(circumstances);
          if (savedSteps[2]) {
            await updateAccidentCircumstances(accidentId, payload);
          } else {
            await saveAccidentCircumstances(accidentId, payload);
          }
          didSave = true;
        }
        if (didSave) {
          setSavedSteps((current) => ({ ...current, 2: true }));
          setDirtySteps((current) => ({ ...current, 2: false }));
          setSavedNotice('Accident circumstances saved');
        }
      } else if (step === 3) {
        if (!accidentId) {
          throw new Error('Create the accident before saving damage details.');
        }

        if (!savedSteps[3] || dirtySteps[3]) {
          const payload = buildDamagePayload(damage);
          if (savedSteps[3]) {
            await updateAccidentDamage(accidentId, payload);
          } else {
            await saveAccidentDamage(accidentId, payload);
          }
          didSave = true;
        }
        if (didSave) {
          setSavedSteps((current) => ({ ...current, 3: true }));
          setDirtySteps((current) => ({ ...current, 3: false }));
          setSavedNotice('Damage details saved');
        }
      } else {
        if (!accidentId) {
          throw new Error('Create the accident before saving people details.');
        }
        if (!savedSteps[4] || dirtySteps[4]) {
          const payload = buildPeoplePayload(people);
          if (savedSteps[4]) {
            await updateAccidentPeople(accidentId, payload);
          } else {
            await saveAccidentPeople(accidentId, payload);
          }
          didSave = true;
        }
        if (didSave) {
          setSavedSteps((current) => ({ ...current, 4: true }));
          setDirtySteps((current) => ({ ...current, 4: false }));
          setSavedNotice('People & evidence saved');
        }
      }

      if (editingFromReview) {
        setEditingFromReview(false);
        setIsReview(true);
      } else if (step === 4) {
        setIsReview(true);
      } else {
        setStep((current) => current + 1);
      }
    } catch (err) {
      showError(getApiError(err));
    } finally {
      requestInFlight.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    setError('');
    if (isReported) {
      if (viewingReportedSection) {
        setViewingReportedSection(false);
        setIsReview(true);
        return;
      }
      navigation.goBack();
      return;
    }
    if (editingFromReview) {
      setEditingFromReview(false);
      setIsReview(true);
    } else if (isReview) {
      setIsReview(false);
      setStep(4);
    } else if (step === 1) {
      navigation.goBack();
    } else {
      setStep((current) => current - 1);
    }
  };


  const submitAccidentReport = async () => {
    if (!accidentId || submitInFlight.current) {
      return;
    }

    submitInFlight.current = true;
    setSubmitting(true);
    setError('');
    try {
      await submitDriverAccident(accidentId);
      setAccidentStatus('REPORTED');
      setIsReview(true);
      setEditingFromReview(false);
      Alert.alert(
        'Accident report submitted',
        'Your report has been sent to your fleet manager.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
        { cancelable: false },
      );
    } catch (submitError) {
      showError(getApiError(submitError));
    } finally {
      submitInFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (
      !accidentId ||
      isReported ||
      submitting ||
      submitConfirmationOpen.current
    ) {
      return;
    }

    submitConfirmationOpen.current = true;
    Alert.alert(
      'Submit accident report?',
      'This will send the completed report to your fleet manager.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            submitConfirmationOpen.current = false;
          },
        },
        {
          text: 'Submit',
          onPress: () => {
            submitConfirmationOpen.current = false;
            submitAccidentReport();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          submitConfirmationOpen.current = false;
        },
      },
    );
  };

  const editStep = (targetStep) => {
    if (isReported) {
      return;
    }
    setError('');
    setEditingFromReview(true);
    setIsReview(false);
    setStep(targetStep);
  };

  const viewReportedStep = (targetStep) => {
    if (!isReported) {
      return;
    }
    setError('');
    setViewingReportedSection(true);
    setIsReview(false);
    setStep(targetStep);
  };

  if (loading) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll scrollRef={scrollRef}>
        <ScreenHeader
          title="Report accident"
          subtitle="Complete each section to create an accident report"
          compact
        />

        <WizardProgress
          step={step}
          isReview={isReview}
          saved={currentStepSaved}
        />
        {savedNotice ? (
          <View style={styles.savedNotice}>
            <Text style={styles.savedNoticeText}>{savedNotice}</Text>
          </View>
        ) : null}
        {accidentId ? (
          <View style={styles.casePanel}>
            <Text style={styles.caseLabel}>Accident case</Text>
            <Text style={styles.caseNumber}>
              {caseNumber || 'Case number not returned'}
            </Text>
          </View>
        ) : null}
        <AlertBanner message={error} />

        {isReview ? (
          <ReviewReport
            basic={basic}
            selectedVehicle={selectedVehicle}
            circumstances={circumstances}
            damage={damage}
            people={people}
            editable={!isReported}
            onEdit={editStep}
            onView={viewReportedStep}
          />
        ) : (
          <>
            {step === 1 ? (
              <>
                <View pointerEvents={isReported ? 'none' : 'auto'}>
                  <ReportAccidentIntroCard
                    vehicleName={selectedVehicle?.vehicleName ?? ''}
                  />
                  <BasicInformationFields
                    value={basic}
                    vehicles={vehicles}
                    selectedVehicle={selectedVehicle}
                    accidentCreated={Boolean(accidentId)}
                    onChange={updateBasic}
                    onVehicleSelect={(vehicleId) => updateBasic({ vehicleId })}
                  />
                </View>
              </>
            ) : null}

            {step === 2 ? (
              <View pointerEvents={isReported ? 'none' : 'auto'}>
                <CircumstancesFields
                  value={circumstances}
                  onChange={updateCircumstances}
                />
              </View>
            ) : null}

            {step === 3 ? (
              <View pointerEvents={isReported ? 'none' : 'auto'}>
                <DamageFields
                  value={damage}
                  onChange={updateDamage}
                  hierarchy={componentHierarchy}
                  hierarchyLoading={componentLoading}
                  hierarchyError={componentError}
                  onRetryHierarchy={() =>
                    setComponentRetry((current) => current + 1)
                  }
                />
              </View>
            ) : null}

            {step === 4 ? (
              <View pointerEvents={isReported ? 'none' : 'auto'}>
                <PeopleEvidenceFields value={people} onChange={updatePeople} />
              </View>
            ) : null}

            {isReported && viewingReportedSection ? (
              <View style={styles.savedNotice}>
                <Text style={styles.savedNoticeText}>Read-only view</Text>
              </View>
            ) : null}
            {!isReported && stepError ? (
              <Text style={styles.validationHint}>{stepError}</Text>
            ) : null}

            <View style={styles.navigationButtons}>
              <Button
                title={
                  isReported
                    ? 'Back to summary'
                    : step === 1
                      ? 'Cancel'
                      : 'Back'
                }
                variant="secondary"
                onPress={handleBack}
                disabled={saving}
                style={styles.navigationButton}
              />
              {!isReported ? (
                <Button
                  title={
                    editingFromReview
                      ? 'Save changes'
                      : step === 4
                        ? 'Save & review'
                        : 'Save & continue'
                  }
                  onPress={handleContinue}
                  disabled={!canContinue}
                  loading={saving}
                  style={styles.navigationButton}
                />
              ) : null}
            </View>
            <Text style={styles.stepFooter}>
              Step {step} of 4{currentStepSaved ? ' · Saved' : ''}
            </Text>
          </>
        )}

        {isReview ? (
          <View style={styles.reviewActions}>
            <Button
              title={isReported ? 'Back to accidents' : 'Back to people & evidence'}
              variant="secondary"
              onPress={handleBack}
              style={styles.reviewButton}
            />

            <Button
              title="Submit Accident Report"
              onPress={handleSubmit}
              loading={submitting}
              disabled={submitting || isReported}
              style={styles.reviewButton}
            />
          </View>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function WizardProgress({ step, isReview, saved }) {
  const current = isReview ? 4 : step;
  const detail = STEP_DETAILS[current - 1];

  return (
    <View style={styles.progressCard}>
      <View style={styles.progressMeta}>
        <Text style={styles.progressStep}>
          {isReview ? 'Review' : `Step ${step} of 4`}
        </Text>
        {saved ? <Text style={styles.savedText}>Saved</Text> : null}
      </View>
      <View style={styles.stepTrack}>
        {STEP_DETAILS.map((item, index) => {
          const stepNumber = index + 1;
          const complete = isReview || stepNumber < step || saved && stepNumber === step;
          const active = !isReview && stepNumber === step;
          return (
            <React.Fragment key={item.title}>
              {index > 0 ? (
                <View
                  style={[
                    styles.stepConnector,
                    stepNumber <= current && styles.stepConnectorComplete,
                  ]}
                />
              ) : null}
              <View
                style={[
                  styles.stepDot,
                  complete && styles.stepDotComplete,
                  active && styles.stepDotActive,
                ]}
              >
                <Text
                  style={[
                    styles.stepDotText,
                    (complete || active) && styles.stepDotTextActive,
                  ]}
                >
                  {complete ? '✓' : stepNumber}
                </Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>
      <Text style={styles.stepTitle}>
        {isReview ? 'Review & submit' : detail.title}
      </Text>
      <Text style={styles.stepDescription}>
        {isReview
          ? 'Review each saved section before final submission.'
          : detail.description}
      </Text>
    </View>
  );
}

function ReviewReport({
  basic,
  selectedVehicle,
  circumstances,
  damage,
  people,
  editable,
  onEdit,
  onView,
}) {
  return (
    <>
      <ReviewSection
        title="Basic Information"
        onEdit={editable ? () => onEdit(1) : () => onView(1)}
        actionLabel={editable ? 'Edit' : 'View'}
      >
        <ReviewValue
          label="Vehicle"
          value={selectedVehicle?.vehicleName}
        />
        <ReviewValue
          label="Registration"
          value={selectedVehicle?.plateNumber}
        />
        <ReviewValue
          label="Incident date"
          value={formatDateTime(dateToIsoDateTime(basic.incidentDate))}
        />
        <ReviewValue label="Location" value={basic.location} />
        <ReviewValue label="Description" value={basic.description} />
        <ReviewValue label="Severity" value={basic.severity} />
        <ReviewValue label="Accident type" value={basic.accidentType} />
        <ReviewValue
          label="Vehicle current location"
          value={
            basic.vehicleAtDifferentLocation
              ? basic.vehicleCurrentLocation
              : basic.location
          }
        />
      </ReviewSection>

      <ReviewSection
        title="Accident Circumstances"
        onEdit={editable ? () => onEdit(2) : () => onView(2)}
        actionLabel={editable ? 'Edit' : 'View'}
      >
        <ReviewValue label="Vehicle purpose" value={circumstances.vehiclePurpose} />
        <ReviewValue
          label="Permission"
          value={displayYesNo(circumstances.hadPermission)}
        />
        <ReviewValue
          label="Goods carried"
          value={displayYesNo(circumstances.goodsCarried)}
        />
        {circumstances.goodsCarried ? (
          <>
            <ReviewValue label="Unloaded weight" value={circumstances.unloadedWeight} />
            <ReviewValue label="Carrying capacity" value={circumstances.carryingCapacity} />
            <ReviewValue label="Weight of load" value={circumstances.weightOfLoad} />
          </>
        ) : null}
        <ReviewValue label="Vehicle speed" value={circumstances.vehicleSpeed} />
        <ReviewValue label="Lamps hit" value={displayYesNo(circumstances.lampsHit)} />
        <ReviewValue label="Horn sounded" value={displayYesNo(circumstances.hornSounded)} />
        <ReviewValue
          label="Driver to blame"
          value={displayYesNo(circumstances.driverToBlame)}
        />
        <ReviewValue
          label="Other person to blame"
          value={displayYesNo(circumstances.otherPersonToBlame)}
        />
        {circumstances.otherPersonToBlame ? (
          <>
            <ReviewValue label="Other person" value={circumstances.otherPersonName} />
            <ReviewValue label="Address" value={circumstances.otherPersonAddress} />
            <ReviewValue label="Phone" value={circumstances.otherPersonPhone} />
            <ReviewValue label="ID" value={circumstances.otherPersonId} />
          </>
        ) : null}
        <ReviewValue
          label="Police reported"
          value={displayYesNo(circumstances.policeReported)}
        />
        {circumstances.policeReported ? (
          <>
            <ReviewValue label="Station" value={circumstances.policeStationName} />
            <ReviewValue label="Station location" value={circumstances.policeStationLocation} />
            <ReviewValue
              label="Statement signed"
              value={displayYesNo(circumstances.policeSignedStatement)}
            />
            <ReviewValue label="Police notes" value={circumstances.policeEvidenceNotes} />
          </>
        ) : null}
      </ReviewSection>

      <ReviewSection
        title="Damage Details"
        onEdit={editable ? () => onEdit(3) : () => onView(3)}
        actionLabel={editable ? 'Edit' : 'View'}
      >
        <ReviewValue
          label="Fleet vehicle damaged"
          value={displayYesNo(damage.vehicleDamageAnswer)}
        />
        <ReviewValue
          label="Damage description"
          value={damage.vehicleDamageStatement}
        />
        <ReviewValue
          label="Affected components"
          value={damage.vehicleComponents.length}
        />
        <ReviewValue
          label="Third-party vehicles damaged"
          value={displayYesNo(damage.thirdPartyVehiclesAnswer)}
        />
        <ReviewValue
          label="Third-party vehicles"
          value={damage.thirdPartyVehicles.length}
        />
        <ReviewValue
          label="Third-party property damaged"
          value={displayYesNo(damage.thirdPartyPropertyDamageAnswer)}
        />
        <ReviewValue
          label="Third-party properties"
          value={damage.thirdPartyProperties.length}
        />
      </ReviewSection>

      <ReviewSection
        title="People & Evidence"
        onEdit={editable ? () => onEdit(4) : () => onView(4)}
        actionLabel={editable ? 'Edit' : 'View'}
      >
        <ReviewValue
          label="Anyone injured"
          value={displayYesNo(people.injuriesAnswer)}
        />
        <ReviewValue
          label="Injured persons"
          value={people.injuredPersons.length}
        />
        <ReviewValue
          label="Witnesses"
          value={people.witnesses.length}
        />
        <ReviewValue label="General comments" value={people.generalComments} />
        <ReviewValue label="Additional notes" value={people.additionalNotes} />
        <ReviewValue label="Photos attached" value={people.photos.length} />
      </ReviewSection>
    </>
  );
}

function displayYesNo(value) {
  if (value === true) {
    return 'Yes';
  }
  if (value === false) {
    return 'No';
  }
  return null;
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  savedNotice: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.success[100],
  },
  savedNoticeText: {
    ...typography.caption,
    color: colors.success[700],
    fontWeight: '700',
  },
  progressCard: {
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate[200],
    backgroundColor: colors.white,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressStep: {
    ...typography.caption,
    color: colors.slate[600],
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  savedText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  stepTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  stepDot: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.slate[300],
    backgroundColor: colors.white,
  },
  stepDotComplete: {
    borderColor: colors.primary[600],
    backgroundColor: colors.primary[600],
  },
  stepDotActive: {
    borderColor: colors.primary[600],
    backgroundColor: colors.primary[50],
  },
  stepDotText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.slate[500],
  },
  stepDotTextActive: {
    color: colors.primary[800],
  },
  stepConnector: {
    height: 2,
    flex: 1,
    backgroundColor: colors.slate[200],
  },
  stepConnectorComplete: {
    backgroundColor: colors.primary[500],
  },
  stepTitle: {
    ...typography.h3,
    color: colors.slate[900],
    fontWeight: '700',
  },
  stepDescription: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
  },
  casePanel: {
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary[200],
    backgroundColor: colors.primary[50],
  },
  caseLabel: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  caseNumber: {
    ...typography.bodySmall,
    color: colors.slate[900],
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  validationHint: {
    ...typography.caption,
    color: colors.warning[700],
    marginBottom: spacing.sm,
  },
  navigationButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  navigationButton: {
    flex: 1,
    marginTop: 0,
  },
  stepFooter: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.slate[500],
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  reviewCaseCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.primary[50],
  },
  reviewActions: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  reviewButton: {
    marginTop: spacing.sm,
  },
  notSubmittedText: {
    ...typography.caption,
    color: colors.warning[700],
    marginVertical: spacing.sm,
  },
});
