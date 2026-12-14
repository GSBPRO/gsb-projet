import { HttpError } from '../../errors/HttpError.js';

const DELIVERY = ['En préparation', 'Expédiée', 'Livrée'];

export function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new HttpError(400, 'QUANTITY', 'Choisissez une quantité entière de 1 à 99.');
  }
}

export function validateCheckout(body) {
  const address = typeof body?.address === 'string' ? body.address.trim() : '';
  if (address.length < 10 || address.length > 255) {
    throw new HttpError(400, 'ADDRESS', 'Saisissez une adresse complète de 10 à 255 caractères.');
  }
  const { simulateFailure = false, cartVersion } = body;
  const allowedFields = ['address', 'simulateFailure', 'cartVersion'];
  if (Object.keys(body).some((key) => !allowedFields.includes(key))
    || typeof simulateFailure !== 'boolean'
    || (cartVersion !== undefined && typeof cartVersion !== 'string')) {
    throw new HttpError(400, 'CHECKOUT', 'Les données de commande sont incorrectes.');
  }
  return { address, simulateFailure, cartVersion };
}

// Le contrôle porte toujours sur le statut relu en base sous verrou.
// Rejouer la dernière modification est sans effet, même après une annulation.
export function transition(current, body) {
  const status = body?.status;
  const step = body?.deliveryStep;
  if (!['En attente', 'Validée', 'Annulée'].includes(status)
    || (step !== undefined && !DELIVERY.includes(step))) {
    throw new HttpError(400, 'STATUS', 'Précisez un statut de commande et une livraison valides.');
  }
  if (status === current.status && (!step || step === current.deliveryStep)) return 'unchanged';
  if (current.status === 'Annulée' || current.deliveryStep === 'Livrée') {
    throw new HttpError(409, 'STATUS', 'Cette commande est terminée.');
  }
  if (status === 'Annulée') {
    if (current.deliveryStep === 'Expédiée') {
      throw new HttpError(409, 'STATUS', 'Une commande expédiée ne peut plus être annulée.');
    }
    return 'cancel';
  }
  if (current.status === 'En attente' && status === 'Validée' && (!step || step === DELIVERY[0])) {
    return 'validate';
  }
  if (current.status === 'Validée' && status === 'Validée'
    && DELIVERY.includes(current.deliveryStep) && DELIVERY.indexOf(step) === DELIVERY.indexOf(current.deliveryStep) + 1) {
    return 'advance';
  }
  throw new HttpError(409, 'STATUS', 'Ce changement de statut est impossible. Actualisez la commande.');
}
