import api from '../api/client';

export const getMyAccidents = async () => {
  const response = await api.get('/accidents/me');
  return response.data;
};

export const getAccident = async (accidentId) => {
  const response = await api.get(`/accidents/${accidentId}`);
  return response.data;
};

export const reportAccident = async (data) => {
  const response = await api.post('/accidents/me/report', data);
  return response.data;
};

export const saveAccidentCircumstances = async (accidentId, data) => {
  const response = await api.post(
    `/company/accidents/${accidentId}/circumstances`,
    data,
  );
  return response.data;
};

export const saveAccidentDamage = async (accidentId, data) => {
  const response = await api.post(`/company/accidents/${accidentId}/damage`, data);
  return response.data;
};

export const saveAccidentPeople = async (accidentId, data) => {
  const response = await api.post(`/company/accidents/${accidentId}/people`, data);
  return response.data;
};



export const updateAccident = async (accidentId, data) => {
  const response = await api.put(
    `/company/accidents/${accidentId}/basics`,
    data,
  );
  return response.data;
};

export const updateAccidentCircumstances = async (accidentId, data) => {
  const response = await api.put(
    `/company/accidents/${accidentId}/circumstances`,
    data,
  );
  return response.data;
};

export const updateAccidentDamage = async (accidentId, data) => {
  const response = await api.put(
    `/company/accidents/${accidentId}/damage`,
    data,
  );
  return response.data;
};

export const updateAccidentPeople = async (accidentId, data) => {
  const response = await api.put(
    `/company/accidents/${accidentId}/people`,
    data,
  );
  return response.data;
};


export const submitDriverAccident = async accidentId => {
  const response = await api.post(
    `/accidents/me/${accidentId}/submit`,
  );
  return response.data;
};