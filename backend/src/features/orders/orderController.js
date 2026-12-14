import { HttpError } from '../../errors/HttpError.js';
import * as cart from './cartService.js';
import * as orders from './orderService.js';

function readId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(400, 'INVALID_ID', 'Numéro incorrect.');
  }
  return Number(value);
}

// Un profil manquant ne doit jamais désactiver le filtre de propriétaire.
export function checkProfessional(req, res, next) {
  if (!req.user.professionalId) {
    throw new HttpError(403, 'NO_PROFILE', 'Profil de professionnel introuvable.');
  }
  next();
}

export async function getCart(req, res) {
  res.json(await cart.getCart(req.user.professionalId));
}

export async function changeQuantity(req, res) {
  const productId = readId(req.params.productId);
  const increment = req.method === 'POST';
  res.json(await cart.changeQuantity(req.user.professionalId, productId, req.body?.quantity, increment));
}

export async function removeItem(req, res) {
  res.json(await cart.removeItem(req.user.professionalId, readId(req.params.productId)));
}

export async function adjustStock(req, res) {
  res.json(await cart.adjustStock(req.user.professionalId));
}

export async function clearCart(req, res) {
  res.json(await cart.clearCart(req.user.professionalId));
}

export async function listOrders(req, res) {
  res.json(await orders.listOrders({ professionalId: req.user.professionalId }));
}

export async function getOrder(req, res) {
  res.json(await orders.getOrder(readId(req.params.orderId), req.user.professionalId));
}

export async function createOrder(req, res) {
  res.status(201).json(await orders.createOrder(req.user, req.body));
}

export async function listAdminOrders(req, res) {
  const { status = '', q = '' } = req.query;
  if (typeof q !== 'string' || q.length > 255 || !['', 'En attente', 'Validée', 'Annulée'].includes(status)) {
    throw new HttpError(400, 'FILTER', 'Filtre de recherche incorrect.');
  }
  res.json(await orders.listOrders({ status, q: q.trim() }));
}

export async function getAdminOrder(req, res) {
  res.json(await orders.getOrder(readId(req.params.orderId)));
}

export async function updateOrder(req, res) {
  res.json(await orders.updateOrder(req.user.id, readId(req.params.orderId), req.body));
}
