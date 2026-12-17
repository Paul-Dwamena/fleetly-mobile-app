import api from '../api/client';

export const getMyIssues = async () => {
  const response = await api.get('/vehicle-issue-reports/me');
  return response.data;
};

export const createIssue = async (data) => {
  const response = await api.post('/vehicle-issue-reports/me', data);
  return response.data;
};

export const getIssue = async (issueId) => {
  const response = await api.get(`/vehicle-issue-reports/${issueId}`);
  return response.data;
};
