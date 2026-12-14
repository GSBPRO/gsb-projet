import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { encodePhoto } from './imageUpload.js';
import { productFields } from './productValidation.js';

const supplier = { role: 'Fournisseur', supplierId: 7 };
const form = {
  name: 'Essai', description: 'Produit de démonstration', format: 'Unité',
  categoryId: '4', laboratoryId: '2', stock: '0', priceHt: '9.95', vatRate: '5.5',
};

test('Un fournisseur propose pour son laboratoire, même si le formulaire indique un autre numéro', () => {
  const product = productFields({ ...form, active: true, validationStatus: 'Accepté' }, supplier, true, true);
  assert.equal(product.laboratoryId, 7);
  assert.equal(product.priceHt, 9.95);
  assert.equal(product.stock, 0);
  assert.equal(product.validationStatus, undefined);
  assert.equal(product.active, undefined);
  const updated = productFields({ ...form, stock: 50 }, supplier, false, false);
  assert.equal(updated.stock, undefined);
});

test('Le serveur refuse une proposition sans photo et des champs numériques incohérents', () => {
  assert.throws(() => productFields(form, supplier, true, false), { code: 'VALIDATION' });
  for (const change of [{ priceHt: 0 }, { priceHt: '0.009' }, { priceHt: true },
    { vatRate: 42 }, { stock: -1 }, { stock: '2.5' }, { categoryId: ['4'] }]) {
    assert.throws(() => productFields({ ...form, ...change }, supplier, true, true), { code: 'VALIDATION' });
  }
});

test('Le serveur décode les photos et livre du WebP, même à partir d’un PNG', async () => {
  const buffer = await sharp({ create: { width: 1400, height: 100, channels: 3, background: '#0080ff' } }).png().toBuffer();
  const encoded = await encodePhoto({ mimetype: 'image/png', buffer });
  const image = await sharp(encoded).metadata();
  assert.equal(image.format, 'webp');
  assert.equal(image.width, 1280);
  await assert.rejects(encodePhoto({ mimetype: 'image/png', buffer: Buffer.from('texte') }), { code: 'VALIDATION' });
  await assert.rejects(encodePhoto({ mimetype: 'image/jpeg', buffer }), { code: 'VALIDATION' });
});
