import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Alert, Linking } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import LoginScreen from '../screens/auth/LoginScreen';
import BottomTabs from './BottomTabs';
import { ConfirmModal, LoadingSpinner } from '../components/common';
import { restoreAuth } from '../store/slices/authSlice';
import {
  downloadLatestApk,
  getLatestAppVersion,
} from '../services/appUpdateService';
import { version } from '../app/config';
import { getApiError } from '../utils/api/error';
import { Storage, STORAGE_KEYS } from '../utils/storage';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const [isLoading, setIsLoading] = useState(true);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [openingUpdate, setOpeningUpdate] = useState(false);
  const checkingUpdate = useRef(false);
  const previousAppState = useRef(AppState.currentState);

  useEffect(() => {
    const hydrateAuth = async () => {
      const auth = await Storage.get(STORAGE_KEYS.AUTH);

      if (auth?.token) {
        dispatch(restoreAuth(auth));
      }

      setIsLoading(false);
    };

    hydrateAuth();
  }, [dispatch]);

  const checkForUpdate = useCallback(async () => {
    if (checkingUpdate.current) {
      return;
    }

    checkingUpdate.current = true;
    try {
      const data = await getLatestAppVersion();
      const latest = data?.app_version?.[0];
      if (!latest?.version_number) {
        console.warn('App version check returned no version information.');
        return;
      }

      if (String(latest.version_number).trim() === String(version).trim()) {
        setUpdateInfo(null);
        return;
      }

      setUpdateInfo(latest);
    } catch (err) {
      console.warn('App version check failed:', getApiError(err));
    } finally {
      checkingUpdate.current = false;
    }
  }, []);

  useEffect(() => {
    checkForUpdate();

    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = previousAppState.current;
      previousAppState.current = nextState;

      if (
        nextState === 'active' &&
        (previousState === 'background' || previousState === 'inactive')
      ) {
        checkForUpdate();
      }
    });

    return () => subscription.remove();
  }, [checkForUpdate]);

  const handleUpdate = async () => {
    setOpeningUpdate(true);

    try {
      let downloadResponse;
      try {
        downloadResponse = await downloadLatestApk();
      } catch (err) {
        if (!updateInfo?.download_link) {
          throw err;
        }
        console.warn(
          'APK download service failed; using the version response link:',
          getApiError(err),
        );
      }

      const downloadLink =
        downloadResponse?.download_link ??
        downloadResponse?.app_version?.[0]?.download_link ??
        updateInfo?.download_link;

      if (
        typeof downloadLink !== 'string' ||
        !/^https?:\/\/\S+$/i.test(downloadLink.trim())
      ) {
        throw new Error('The APK download link is missing or invalid.');
      }

      await Linking.openURL(downloadLink.trim());
    } catch (err) {
      console.warn('APK download failed:', getApiError(err));

      Alert.alert(
        'Update unavailable',
        getApiError(err),
      );
    } finally {
      setOpeningUpdate(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {isAuthenticated ? (
            <Stack.Screen name="Main" component={BottomTabs} />
          ) : (
            <Stack.Screen name="Login" component={LoginScreen} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <ConfirmModal
        visible={Boolean(updateInfo)}
        title="Update required"
        message={
          updateInfo
            ? `Fleetly ${updateInfo.version_number} is required to continue.${updateInfo.release_notes ? `\n\n${updateInfo.release_notes}` : ''}`
            : ''
        }
        confirmLabel="Update"
        loading={openingUpdate}
        dismissible={false}
        onConfirm={handleUpdate}
      />
    </>
  );
}
