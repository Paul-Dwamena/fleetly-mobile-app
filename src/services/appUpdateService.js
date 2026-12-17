import api from '../api/client';

export const getLatestAppVersion = async () => {
  const response = await api.get('/app-version');
  return response.data;
};

export const downloadLatestApk = async () => {
  const response = await api.get('/app-version/apk');
  return response.data;
};
