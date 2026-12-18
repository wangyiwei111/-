import request from './request';

export function getOrdersApi(params) {
  return request.get('/orders', { params });
}

export function createOrderApi(payload) {
  return request.post('/orders', payload);
}

export function cancelOrderApi(id) {
  return request.patch(`/orders/${id}/cancel`);
}

export function updateOrderStatusApi(id, status) {
  return request.patch(`/orders/${id}/status`, { status });
}
