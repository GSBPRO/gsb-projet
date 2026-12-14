import { api } from '../../utils/api.js';

export const MAX_QUANTITY = 99;

export function loadCart(signal) {
  return api('/cart', { signal });
}

// Un ajout incrémente le panier en base. Une modification fixe la quantité.
export function addItem(productId, quantity) {
  return api('/cart/items/' + productId, { method: 'POST', body: { quantity } });
}

export function setQuantity(productId, quantity) {
  return api('/cart/items/' + productId, { method: 'PUT', body: { quantity } });
}

export function removeItem(productId) {
  return api('/cart/items/' + productId, { method: 'DELETE' });
}

export function adjustStock() {
  return api('/cart/adjust-stock', { method: 'POST' });
}

export function clearCart() {
  return api('/cart', { method: 'DELETE' });
}

export function findStockIssues(lines) {
  return lines
    .filter((line) => line.quantity > line.product.stock)
    .map((line) => ({ productId: line.product.id, name: line.product.name, available: line.product.stock }));
}
