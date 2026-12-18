import request from './request';

export function getServicesApi(params) {
  return request.get('/services', { params });
}

export function createServiceApi(payload) {
  return request.post('/services', payload);
}

export function updateServiceApi(id, payload) {
  return request.put(`/services/${id}`, payload);
}

export function deleteServiceApi(id) {
  return request.delete(`/services/${id}`);
}
