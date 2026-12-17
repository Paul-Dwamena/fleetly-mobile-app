import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import {
  AlertBanner,
  Button,
  LoadingSpinner,
  Screen,
  ScreenActionButton,
} from '../../components/common';
import TrainingSummaryCard from './components/TrainingSummaryCard';
import {
  getTraining,
  submitTrainingCompletion,
} from '../../services/trainingService';
import { getApiError } from '../../utils/api/error';
import { spacing } from '../../theme';
import { canSubmitCompletion } from './utils/trainingStatus';

export default function TrainingDetailScreen({ route, navigation }) {
  const { trainingId } = route.params;
  const [training, setTraining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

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
    const loadTraining = async () => {
      try {
        setError('');
        setLoading(true);
        const data = await getTraining(trainingId);
        setTraining(data);
      } catch (err) {
        showError(getApiError(err));
      } finally {
        setLoading(false);
      }
    };

    loadTraining();
  }, [trainingId]);

  useEffect(() => {
    if (training?.trainingName) {
      navigation.setOptions({ title: training.trainingName });
    }
  }, [training?.trainingName, navigation]);

  const submitTraining = async () => {
    setError('');
    setSubmitting(true);

    try {
      await submitTrainingCompletion(trainingId);
      setTraining((current) => (
        current ? { ...current, status: 'PENDING_VERIFICATION' } : current
      ));

      try {
        const refreshedTraining = await getTraining(trainingId);
        const refreshedStatus = refreshedTraining.status;
        setTraining({
          ...refreshedTraining,
          status: !refreshedStatus || canSubmitCompletion(refreshedStatus)
            ? 'PENDING_VERIFICATION'
            : refreshedStatus,
        });
      } catch (refreshError) {
        showError(
          `Your submission was received, but the latest status could not be refreshed. ${getApiError(refreshError)}`,
        );
      }

      Alert.alert(
        'Submitted for verification',
        'Your training completion has been submitted for verification.',
      );
    } catch (err) {
      showError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <LoadingSpinner fullScreen />
      </Screen>
    );
  }

  const showSubmitButton = training && canSubmitCompletion(training.status);

  return (
    <Screen scroll scrollRef={scrollRef}>
      {error && !training ? (
        <>
          <AlertBanner message={error} />
          <Button
            title="Go back"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          />
        </>
      ) : null}

      {training ? (
        <>
          <TrainingSummaryCard training={training} />

          {error ? <AlertBanner message={error} /> : null}

          {showSubmitButton ? (
            <ScreenActionButton
              title="Submit training completion"
              onPress={submitTraining}
              loading={submitting}
              compact
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    marginBottom: spacing.lg,
  },
});
