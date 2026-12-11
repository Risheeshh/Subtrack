import apiClient from './client.js';

export async function getSummary() {
  const response = await apiClient.get('/summary');
  return response.data.data;
}
