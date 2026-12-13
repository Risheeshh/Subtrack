import apiClient from './client.js';

export async function getSubscriptions(params) {
  const response = await apiClient.get('/subscriptions', { params });
  return response.data.data;
}

export async function getSubscription(id) {
  const response = await apiClient.get(`/subscriptions/${id}`);
  return response.data.data;
}

export async function createSubscription(data) {
  const response = await apiClient.post('/subscriptions', data);
  return response.data.data;
}

export async function updateSubscription(id, data) {
  const response = await apiClient.patch(`/subscriptions/${id}`, data);
  return response.data.data;
}

export async function updateSubscriptionStatus(id, status) {
  const response = await apiClient.patch(`/subscriptions/${id}/status`, {
    status,
  });
  return response.data.data;
}

export async function markSubscriptionPaid(id) {
  const response = await apiClient.post(`/subscriptions/${id}/paid`);
  return response.data.data;
}

export async function deleteSubscription(id) {
  const response = await apiClient.delete(`/subscriptions/${id}`);
  return response.data.data;
}
