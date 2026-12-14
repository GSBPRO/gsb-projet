import { randomBytes } from 'node:crypto';
import { transaction } from '../../config/database.js';
import { logAdminAction } from '../../config/logger.js';
import { HttpError } from '../../errors/HttpError.js';
import * as carts from './cartRepository.js';
import { describeCart } from './cartService.js';
import * as orders from './orderRepository.js';
import { transition, validateCheckout } from './orderRules.js';
import { totalsFor } from './price.js';

function notFound() {
  return new HttpError(404, 'NOT_FOUND', 'Commande introuvable.');
}

// Une seule lecture pour les commandes et leurs lignes, une seconde pour
// les événements associés. Les deux utilisent le même instantané MySQL.
async function findOrders(connection, filters) {
  const rows = await orders.readOrders(connection, filters);
  if (!rows.length) return [];

  const byId = new Map();
  for (const row of rows) {
    if (!byId.has(row.id)) {
      byId.set(row.id, {
        id: row.id, reference: row.reference, date: row.date,
        status: row.status, deliveryAddress: row.deliveryAddress,
        userId: row.userId, customer: row.customer, paymentStatus: row.paymentStatus,
        deliveryStep: row.status === 'Validée' ? row.deliveryStep : null,
        trackingNumber: row.status === 'Validée' ? row.trackingNumber : null,
        totals: { ht: Number(row.ht), vat: Number(row.vat), ttc: Number(row.ttc) },
        lines: [], history: [],
      });
    }
    byId.get(row.id).lines.push({
      productId: row.productId, name: row.name, quantity: row.quantity,
      priceHt: Number(row.priceHt), vatRate: Number(row.vatRate), priceTtc: Number(row.priceTtc),
    });
  }
  for (const order of byId.values()) {
    order.totals.vatByRate = totalsFor(order.lines).vatByRate;
  }
  const history = await orders.readHistory(connection, [...byId.keys()]);
  for (const { orderId, ...event } of history) {
    byId.get(orderId).history.push(event);
  }
  return [...byId.values()];
}

async function findOrder(connection, orderId, professionalId) {
  const [order] = await findOrders(connection, { orderId, professionalId });
  if (!order) throw notFound();
  return order;
}

export function listOrders(filters) {
  return transaction((connection) => findOrders(connection, filters));
}

export function getOrder(orderId, professionalId) {
  return transaction((connection) => findOrder(connection, orderId, professionalId));
}

function checkCart(cart, version) {
  if (!cart.lines.length) throw new HttpError(409, 'EMPTY', 'Votre panier est vide.');

  const unavailable = cart.lines
    .filter(({ product, quantity }) => product.stock < quantity)
    .map(({ product }) => ({ productId: product.id, name: product.name, available: product.stock }));
  if (unavailable.length) {
    throw new HttpError(409, 'STOCK', 'Le stock ne couvre plus toute votre commande.', unavailable);
  }
  if (version !== undefined && version !== cart.cartVersion) {
    throw new HttpError(409, 'CART_CHANGED', 'Le panier ou les prix ont changé. Vérifiez le nouveau récapitulatif.');
  }
  // Les totaux de COMMANDE sont des DECIMAL(10,2).
  if (cart.totals.ttc > 99999999.99) {
    throw new HttpError(409, 'TOTAL', 'Montant trop élevé. Réduisez les quantités du panier.');
  }
}

async function moveStock(connection, productId, variation, userId, reason) {
  const updated = await orders.changeStock(connection, productId, variation, userId, reason);
  if (!updated) {
    throw new HttpError(409, 'STOCK', 'Le stock ne permet pas cette opération.');
  }
}

export function createOrder(user, body) {
  const { address, simulateFailure, cartVersion } = validateCheckout(body);
  return transaction(async (connection) => {
    // Les prix, quantités et stocks proviennent de la base sous verrou.
    // Deux validations du même panier ne peuvent pas le débiter deux fois.
    const cartId = await carts.lockCart(connection, user.professionalId);
    const rows = await carts.cartRows(connection, user.professionalId, true);
    const cart = describeCart(rows);
    checkCart(cart, cartVersion);
    if (simulateFailure) {
      throw new HttpError(409, 'PAYMENT', 'Le paiement simulé a échoué. Votre panier est conservé.');
    }

    const day = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const reference = 'GSB-' + day + '-' + randomBytes(6).toString('hex').toUpperCase();
    const orderId = await orders.insertOrder(connection, user.professionalId, reference, address, cart.totals);
    for (const line of cart.lines) {
      await orders.insertLine(connection, orderId, line);
      await moveStock(connection, line.productId, -line.quantity, user.id, 'Commande ' + reference);
    }
    await orders.recordPayment(connection, orderId, reference);
    await orders.prepareDelivery(connection, orderId, reference);
    await orders.recordStatus(connection, orderId, 'Validée', 'Paiement simulé réussi, en préparation');
    await carts.emptyCart(connection, cartId);
    return findOrder(connection, orderId, user.professionalId);
  });
}

export async function updateOrder(adminId, orderId, body) {
  const { order, action } = await transaction(async (connection) => {
    const current = await orders.lockOrder(connection, orderId);
    if (!current) throw notFound();
    const action = transition(current, body);
    if (action !== 'unchanged') {
      await applyTransition(connection, adminId, orderId, current, action, body);
    }
    return { order: await findOrder(connection, orderId), action };
  });

  if (action !== 'unchanged') {
    await logAdminAction({
      adminId, action: 'MODIFICATION_COMMANDE', targetType: 'COMMANDE', targetId: orderId,
      details: { status: order.status, deliveryStep: order.deliveryStep },
    });
  }
  return order;
}

async function applyTransition(connection, adminId, orderId, current, action, { status, deliveryStep }) {
  let comment;
  if (action === 'advance') {
    await orders.advanceDelivery(connection, orderId, deliveryStep);
    comment = 'Livraison · ' + deliveryStep;
  } else {
    await orders.updateStatus(connection, orderId, status);
    const lines = await orders.orderQuantities(connection, orderId);
    if (action === 'cancel') {
      // Seules les commandes validées ont déjà débité le stock.
      if (current.status === 'Validée') {
        for (const line of lines) {
          await moveStock(connection, line.productId, line.quantity, adminId, 'Annulation ' + current.reference);
        }
      }
      comment = 'Annulation avant expédition';
    } else {
      // Les commandes créées par le paiement sont déjà validées. Cette
      // transition sert aux commandes en attente présentes dans la base.
      if (!lines.length) throw new HttpError(409, 'EMPTY', 'La commande ne contient aucun article.');
      for (const line of lines) {
        const product = await carts.lockProduct(connection, null, line.productId);
        if (!product?.sellable) throw new HttpError(409, 'STOCK', 'Un produit n’est plus disponible.');
        await moveStock(connection, line.productId, -line.quantity, adminId, 'Commande ' + current.reference);
      }
      if (!current.deliveryStep) await orders.prepareDelivery(connection, orderId, current.reference);
      comment = 'Commande validée, en préparation';
    }
  }
  await orders.recordStatus(connection, orderId, status, comment);
}
