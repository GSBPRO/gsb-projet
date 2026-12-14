import { api } from '../../utils/api.js';

export const ADDRESS_MIN = 10;
export const ADDRESS_MAX = 255;
export const DELIVERY_STEPS = ['En préparation', 'Expédiée', 'Livrée'];

// Aucun prix, numéro de compte ou numéro de carte n'est transmis.
// L'empreinte permet de détecter un panier modifié depuis le récapitulatif.
export function createOrder({ address, simulateFailure, cartVersion }) {
  return api('/orders', { method: 'POST', body: { address, simulateFailure, cartVersion } });
}

export function listOrders() {
  return api('/orders');
}

export async function getOrder(orderId) {
  if (!/^[1-9]\d*$/.test(orderId) || !Number.isSafeInteger(Number(orderId))) return null;
  try {
    return await api('/orders/' + orderId);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export function listAllOrders() {
  return api('/admin/orders');
}

export function updateOrder(orderId, { status, deliveryStep }) {
  const body = status === 'Validée' ? { status, deliveryStep } : { status };
  return api('/admin/orders/' + orderId, { method: 'PUT', body });
}
