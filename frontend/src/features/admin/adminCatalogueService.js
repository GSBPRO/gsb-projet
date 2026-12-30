import { api } from '../../utils/api.js';

export function setProductActive(id, active) {
  return api(`/admin/products/${id}/active`, { method: 'PATCH', body: { active } });
}

export function deleteProduct(id) {
  return api(`/admin/products/${id}`, { method: 'DELETE' });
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
