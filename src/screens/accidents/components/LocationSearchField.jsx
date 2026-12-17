import Config from 'react-native-config';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { Input } from '../../../components/common';
import { colors, spacing, typography } from '../../../theme';

const AUTOCOMPLETE_URL = 'https://places.googleapis.com/v1/places:autocomplete';
const FIELD_MASK =
  'suggestions.placePrediction.placeId,suggestions.placePrediction.text';

export default function LocationSearchField({
  label,
  value,
  onChange,
  placeholder,
}) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const apiKey = Config.GOOGLE_PLACES_API_KEY?.trim() || '';

  useEffect(() => {
    const input = query.trim();
    if (!visible || input.length < 3 || !apiKey) {
      setSuggestions([]);
      setLoading(false);
      setError('');
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(AUTOCOMPLETE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': FIELD_MASK,
          },
          body: JSON.stringify({ input }),
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result?.error?.message || 'Google Maps location search failed.',
          );
        }

        if (!cancelled) {
          setSuggestions(
            (Array.isArray(result?.suggestions) ? result.suggestions : [])
              .map((item) => item?.placePrediction)
              .filter((prediction) => prediction?.placeId && prediction?.text?.text)
              .map((prediction) => ({
                id: prediction.placeId,
                description: prediction.text.text,
              })),
          );
        }
      } catch (requestError) {
        if (!cancelled && !controller.signal.aborted) {
          setSuggestions([]);
          setError(
            requestError?.message || 'Google Maps location search failed.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [apiKey, query, visible]);

  const openSelector = () => {
    setQuery(value || '');
    setSuggestions([]);
    setError('');
    setVisible(true);
  };

  const selectLocation = (location) => {
    onChange(location);
    setVisible(false);
  };

  return (
    <>
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value || placeholder}`}
          onPress={openSelector}
          style={styles.selectedLocation}
        >
          <Text
            numberOfLines={2}
            style={[styles.selectedText, !value && styles.placeholder]}
          >
            {value || placeholder}
          </Text>
          <Icon name="search-outline" size={20} color={colors.primary[700]} />
        </Pressable>
      </View>

      <Modal
        transparent
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View style={styles.titleContainer}>
                <Text style={styles.modalTitle}>Search location</Text>
                <Text style={styles.modalDescription}>
                  Find a place using Google Maps or enter the location yourself.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close location search"
                onPress={() => setVisible(false)}
                hitSlop={10}
                style={styles.closeButton}
              >
                <Icon name="close" size={22} color={colors.slate[600]} />
              </Pressable>
            </View>

            <Input
              label="Location"
              value={query}
              onChangeText={setQuery}
              placeholder="Search an address or place"
              autoCapitalize="words"
              compact
            />

            {!apiKey ? (
              <Text style={styles.configurationMessage}>
                Google Maps search is not configured. Add
                GOOGLE_PLACES_API_KEY to your local .env file, or enter a
                location above.
              </Text>
            ) : null}

            {loading ? (
              <View style={styles.stateRow}>
                <ActivityIndicator size="small" color={colors.primary[600]} />
                <Text style={styles.stateText}>Searching Google Maps…</Text>
              </View>
            ) : null}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.results}
              contentContainerStyle={styles.resultsContent}
            >
              {suggestions.map((suggestion) => (
                <Pressable
                  key={suggestion.id}
                  accessibilityRole="button"
                  onPress={() => selectLocation(suggestion.description)}
                  style={styles.suggestion}
                >
                  <Icon
                    name="location-outline"
                    size={18}
                    color={colors.slate[500]}
                  />
                  <Text style={styles.suggestionText}>
                    {suggestion.description}
                  </Text>
                </Pressable>
              ))}
              {apiKey &&
              query.trim().length >= 3 &&
              !loading &&
              !error &&
              suggestions.length === 0 ? (
                <Text style={styles.stateText}>No matching locations found.</Text>
              ) : null}
            </ScrollView>

            {apiKey ? (
              <Text accessibilityLabel="Google Maps attribution" style={styles.attribution}>
                Google Maps
              </Text>
            ) : null}

            {query.trim() ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => selectLocation(query.trim())}
                style={styles.useTextButton}
              >
                <Text style={styles.useText}>
                  Use “{query.trim()}” as location
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fieldContainer: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    color: colors.slate[800],
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  selectedLocation: {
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
  selectedText: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  placeholder: {
    color: colors.slate[400],
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modal: {
    maxHeight: '85%',
    padding: spacing.lg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  titleContainer: {
    flex: 1,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.slate[900],
    fontWeight: '700',
  },
  modalDescription: {
    ...typography.caption,
    color: colors.slate[600],
    marginTop: spacing.xs,
  },
  closeButton: {
    padding: spacing.xs,
  },
  configurationMessage: {
    ...typography.caption,
    color: colors.warning[700],
    marginBottom: spacing.sm,
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  stateText: {
    ...typography.caption,
    color: colors.slate[600],
    paddingVertical: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger[600],
    marginBottom: spacing.sm,
  },
  results: {
    flexGrow: 0,
    maxHeight: 320,
  },
  resultsContent: {
    paddingBottom: spacing.sm,
  },
  suggestion: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.slate[200],
  },
  suggestionText: {
    ...typography.bodySmall,
    color: colors.slate[800],
    flex: 1,
  },
  attribution: {
    alignSelf: 'flex-end',
    color: '#5E5E5E',
    fontFamily: 'sans-serif',
    fontSize: 12,
    fontWeight: '400',
    marginVertical: spacing.sm,
  },
  useTextButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    borderRadius: 10,
    backgroundColor: colors.primary[600],
  },
  useText: {
    ...typography.bodySmall,
    color: colors.white,
    fontWeight: '700',
  },
});
