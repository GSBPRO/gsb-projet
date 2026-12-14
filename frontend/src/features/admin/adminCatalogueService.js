import { api } from '../../utils/api.js';

export const REASON_MAX = 150;

export function setProductActive(id, active) {
  return api(`/admin/products/${id}/active`, { method: 'PATCH', body: { active } });
}

export function deleteProduct(id) {
  return api(`/admin/products/${id}`, { method: 'DELETE' });
}

export function adjustStock(product, delta, reason) {
  return api(`/admin/products/${product.id}/stock`, {
    method: 'POST', body: { delta, reason, stockBefore: product.stock },
  });
}

export function listStockMovements(id) {
  return api(`/admin/products/${id}/stock`);
}

export function reviewProduct(product, decision, reason) {
  return api(`/admin/products/${product.id}/review`, {
    method: 'POST', body: { decision, reason, revision: product.revision },
  });
}

export function listCategories() {
  return api('/admin/categories');
}

export function createCategory(name) {
  return api('/admin/categories', { method: 'POST', body: { name } });
}

export function renameCategory(id, name) {
  return api(`/admin/categories/${id}`, { method: 'PATCH', body: { name } });
}

export function setCategoryActive(id, active) {
  return api(`/admin/categories/${id}`, { method: 'PATCH', body: { active } });
}
