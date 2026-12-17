import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, spacing, typography } from '../../../theme';
import { loadVehicleComponentSelectorData } from '../../../services/vehicleComponentService';
import {
  applyLevelChange,
  getComponentLevelsFromPath,
  getComponentPathLabel,
  getLevelOptions,
  getSelectedComponentPath,
  VEHICLE_COMPONENT_LEVEL_KEYS,
} from '../utils/vehicleComponentTreeHelpers';

const EMPTY_COMPONENT_PATH = [];

export default function ComponentLevelSelect({
  value = '',
  path = EMPTY_COMPONENT_PATH,
  hierarchy: hierarchyProp,
  onChange,
  active = true,
  label = 'Vehicle component',
  required = false,
}) {
  const [hierarchy, setHierarchy] = useState([]);
  const [levels, setLevels] = useState(() => getComponentLevelsFromPath(path));
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setLevels(getComponentLevelsFromPath(path));
  }, [path]);

  useEffect(() => {
    if (Array.isArray(hierarchyProp)) {
      setHierarchy(hierarchyProp);
      setLoading(false);
      setLoadError('');
      return undefined;
    }

    if (!active) {
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    loadVehicleComponentSelectorData({ activeOnly: true })
      .then(({ hierarchy: loadedHierarchy }) => {
        if (!cancelled) {
          setHierarchy(loadedHierarchy);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setHierarchy([]);
          setLoadError(
            err?.status === 401 || err?.status === 403
              ? 'Vehicle components are not available for this account yet.'
              : err?.message || 'Unable to load vehicle components.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [active, hierarchyProp, retryCount]);

  const selectedPath = useMemo(
    () => getSelectedComponentPath(hierarchy, levels),
    [hierarchy, levels],
  );
  const selectedNode = selectedPath.length
    ? selectedPath[selectedPath.length - 1]
    : null;
  const selectedLabel = getComponentPathLabel(path);

  const chooseComponent = () => {
    if (!selectedNode) {
      return;
    }

    onChange?.(selectedNode.id, selectedNode, selectedPath);
    setExpanded(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={styles.field}
      >
        <Text
          numberOfLines={2}
          style={[styles.fieldText, !value && styles.placeholder]}
        >
          {value && selectedLabel ? selectedLabel : 'Select a vehicle component'}
        </Text>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.slate[500]}
        />
      </Pressable>

      {expanded ? (
        <View style={styles.panel}>
          {loading ? (
            <View style={styles.stateRow}>
              <ActivityIndicator size="small" color={colors.primary[600]} />
              <Text style={styles.stateText}>Loading components…</Text>
            </View>
          ) : loadError ? (
            <View style={styles.errorBlock}>
              <Text style={styles.errorText}>{loadError}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetryCount((count) => count + 1)}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : hierarchy.length === 0 ? (
            <Text style={styles.stateText}>
              No active vehicle components are available.
            </Text>
          ) : (
            <>
              <ScrollView
                nestedScrollEnabled
                style={styles.levelScroll}
                contentContainerStyle={styles.levelContent}
                keyboardShouldPersistTaps="handled"
              >
                {VEHICLE_COMPONENT_LEVEL_KEYS.map((key, index) => {
                  const options = getLevelOptions(hierarchy, levels, key);
                  if (options.length === 0) {
                    return null;
                  }

                  const selectedId = levels[key];
                  return (
                    <View key={key} style={styles.levelBlock}>
                      <Text style={styles.levelLabel}>
                        {index === 0 ? 'Component category' : `Level ${index + 1}`}
                      </Text>
                      <View style={styles.options}>
                        {options.map((component) => {
                          const selected = component.id === selectedId;
                          return (
                            <Pressable
                              key={component.id}
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                              onPress={() =>
                                setLevels((current) =>
                                  applyLevelChange(current, key, component.id),
                                )
                              }
                              style={[
                                styles.option,
                                selected && styles.optionSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.optionText,
                                  selected && styles.optionTextSelected,
                                ]}
                              >
                                {component.name || component.code || 'Unnamed component'}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {selectedNode ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={chooseComponent}
                  style={styles.confirmSelection}
                >
                  <Text style={styles.confirmText}>
                    Use {selectedNode.name || selectedNode.code}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    color: colors.slate[800],
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  required: {
    color: colors.danger[600],
  },
  field: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.slate[300],
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  fieldText: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  placeholder: {
    color: colors.slate[400],
  },
  panel: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.slate[50],
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  stateText: {
    ...typography.caption,
    color: colors.slate[600],
  },
  errorBlock: {
    gap: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger[600],
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  retryText: {
    ...typography.caption,
    color: colors.primary[800],
    fontWeight: '700',
  },
  levelScroll: {
    maxHeight: 300,
  },
  levelContent: {
    gap: spacing.md,
  },
  levelBlock: {
    gap: spacing.xs,
  },
  levelLabel: {
    ...typography.caption,
    color: colors.slate[600],
    fontWeight: '700',
  },
  options: {
    gap: spacing.xs,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  optionSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  optionText: {
    ...typography.caption,
    color: colors.slate[700],
  },
  optionTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
  confirmSelection: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.primary[600],
  },
  confirmText: {
    ...typography.bodySmall,
    color: colors.white,
    fontWeight: '700',
  },
});
