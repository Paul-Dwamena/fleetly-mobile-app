import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { listCatalogItems } from '../../../services/catalogService';
import { colors, spacing, typography } from '../../../theme';

export default function IssueTypeSelector({
  value = '',
  onChange,
  active = true,
}) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    listCatalogItems('ISSUE_TYPES')
      .then((items) => {
        if (!cancelled) {
          setOptions(items);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOptions([]);
          setError(err?.message || 'Unable to load issue types.');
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
  }, [active, retryCount]);

  const selectedOption = options.find((option) => option.id === value);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Issue type</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={styles.field}
      >
        <Text style={[styles.fieldText, !selectedOption && styles.placeholder]}>
          {selectedOption?.label || 'Select an issue type'}
        </Text>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.slate[500]}
        />
      </Pressable>

      {expanded ? (
        <View style={styles.optionsPanel}>
          {loading ? (
            <View style={styles.stateRow}>
              <ActivityIndicator size="small" color={colors.primary[600]} />
              <Text style={styles.stateText}>Loading issue types…</Text>
            </View>
          ) : error ? (
            <View style={styles.errorBlock}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetryCount((count) => count + 1)}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : options.length === 0 ? (
            <Text style={styles.stateText}>No issue types are available.</Text>
          ) : (
            options.map((option) => {
              const selected = option.id === value;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    onChange?.(option.id, option);
                    setExpanded(false);
                  }}
                  style={[styles.option, selected && styles.optionSelected]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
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
  optionsPanel: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.slate[200],
    borderRadius: 12,
    backgroundColor: colors.slate[50],
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  stateText: {
    ...typography.caption,
    color: colors.slate[600],
  },
  errorBlock: {
    gap: spacing.sm,
    padding: spacing.sm,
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
  option: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  optionSelected: {
    backgroundColor: colors.primary[50],
  },
  optionText: {
    ...typography.bodySmall,
    color: colors.slate[700],
  },
  optionTextSelected: {
    color: colors.primary[800],
    fontWeight: '700',
  },
});
