import assert from 'node:assert/strict';
import test from 'node:test';
import { transition, validateCheckout, validateQuantity } from './orderRules.js';
import { priceWithTax, totalsFor } from './price.js';

test('La TVA est arrondie sur le prix unitaire, y compris au demi-centime', () => {
  assert.equal(priceWithTax('0.05', '10.00'), 0.06);
  assert.equal(priceWithTax('5.00', '2.10'), 5.11);
  assert.equal(priceWithTax(1.70, 5.5), 1.79);
  assert.equal(priceWithTax(1.15, 0), 1.15);
});

test('Les lignes de commande conservent leurs prix et cumulent la TVA par taux', () => {
  const lines = [
    { priceHt: 5, vatRate: 2.1, priceTtc: 5.11, quantity: 3 },
    { priceHt: 2.5, vatRate: 20, priceTtc: 3, quantity: 1 },
    { priceHt: 1, vatRate: 2.1, priceTtc: 1.02, quantity: 2 },
  ];
  assert.deepEqual(totalsFor(lines), {
    ht: 19.5, vat: 0.87, ttc: 20.37,
    vatByRate: [{ rate: 2.1, amount: 0.37 }, { rate: 20, amount: 0.5 }],
  });
  assert.deepEqual(totalsFor([]), { ht: 0, vat: 0, ttc: 0, vatByRate: [] });
});

test('Seules les quantités entières entre 1 et 99 sont acceptées', () => {
  validateQuantity(1);
  validateQuantity(99);
  for (const invalid of [-1, 0, 0.25, 100, '4', null, undefined]) {
    assert.throws(() => validateQuantity(invalid), { code: 'QUANTITY' });
  }
});

test('Le paiement simulé accepte une adresse, un choix de simulation et une empreinte de panier', () => {
  const address = '2 rue de la Démo, 75001 Paris';
  assert.equal(validateCheckout({ address: ' ' + address + ' ' }).address, address);
  assert.throws(() => validateCheckout({ address: 'court' }), { code: 'ADDRESS' });
  assert.throws(() => validateCheckout({ address: 'x'.repeat(256) }), { code: 'ADDRESS' });
  for (const extra of [{ simulateFailure: 'non' }, { userId: 5 }, { card: 'test' }, { price: 1 }]) {
    assert.throws(() => validateCheckout({ address, ...extra }), { code: 'CHECKOUT' });
  }
});

test('La livraison avance par étape, sans retour en arrière ni modification après livraison', () => {
  const pending = { status: 'En attente' };
  const preparing = { status: 'Validée', deliveryStep: 'En préparation' };
  const shipped = { status: 'Validée', deliveryStep: 'Expédiée' };
  const delivered = { status: 'Validée', deliveryStep: 'Livrée' };
  assert.equal(transition(pending, preparing), 'validate');
  assert.equal(transition(preparing, shipped), 'advance');
  assert.equal(transition(shipped, delivered), 'advance');
  assert.equal(transition(shipped, shipped), 'unchanged');
  for (const [from, to] of [[preparing, pending], [preparing, delivered], [shipped, preparing], [delivered, shipped]]) {
    assert.throws(() => transition(from, to), { code: 'STATUS' });
  }
});

test('L’annulation est définitive et une seconde requête ne recrédite aucun stock', () => {
  const preparing = { status: 'Validée', deliveryStep: 'En préparation' };
  const cancelled = { status: 'Annulée' };
  assert.equal(transition(preparing, cancelled), 'cancel');
  assert.equal(transition(cancelled, cancelled), 'unchanged');
  assert.throws(() => transition(cancelled, preparing), { code: 'STATUS' });
  for (const deliveryStep of ['Expédiée', 'Livrée']) {
    assert.throws(() => transition({ status: 'Validée', deliveryStep }, cancelled), { code: 'STATUS' });
  }
});
