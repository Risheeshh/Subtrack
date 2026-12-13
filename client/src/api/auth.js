import apiClient from './client.js';

export async function register(credentials) {
  const response = await apiClient.post('/auth/register', credentials);
  return response.data.data;
}

export async function login(credentials) {
  const response = await apiClient.post('/auth/login', credentials);
  return response.data.data;
}

export async function googleSignIn(credential) {
  const response = await apiClient.post('/auth/google', { credential });
  return response.data.data;
}

export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data.data;
}
