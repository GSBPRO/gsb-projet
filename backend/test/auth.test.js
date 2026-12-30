import assert from 'node:assert/strict';
import test from 'node:test';
import { readSupplier } from '../src/features/suppliers/supplierValidation.js';
import { readAccount, readProfile, readId, checkPassword } from '../src/features/auth/validators.js';

const professional = {
  firstName: 'Lina', lastName: 'Martin', email: ' Lina.Martin@GSB-DEMO.fr ',
  role: 'Professionnel', profession: 'Pharmacienne', professionalNumber: '00000000001',
};

test('Le profil personnel accepte uniquement les champs du rôle', () => {
  const values = { phone: ' 01 23 45 67 89 ', profession: ' Médecin ', email: 'test@example.fr', role: 'Administrateur' };
  assert.deepEqual(readProfile(values, 'Professionnel'), { phone: '01 23 45 67 89', profession: 'Médecin' });
  assert.deepEqual(readProfile(values, 'Fournisseur'), { phone: '01 23 45 67 89' });
  assert.deepEqual(readProfile({ phone: '' }, 'Administrateur'), { phone: null });
  assert.throws(() => readProfile({ phone: 'ab' }, 'Professionnel'), { code: 'INVALID_PHONE' });
  assert.throws(() => readProfile({ role: 'Administrateur' }, 'Professionnel'), { code: 'VALIDATION' });
});

test('L’adresse professionnelle est facultative et réservée au professionnel', () => {
  const values = { address: ' 1 rue Exemple ', postalCode: '75001', city: 'Paris' };
  assert.deepEqual(readProfile(values, 'Professionnel'), { address: '1 rue Exemple', postalCode: '75001', city: 'Paris' });
  assert.deepEqual(readProfile({ postalCode: '' }, 'Professionnel'), { postalCode: null });
  assert.throws(() => readProfile(values, 'Fournisseur'), { code: 'VALIDATION' });
  for (const postalCode of ['7500', '75001a', 75001]) {
    assert.throws(() => readProfile({ postalCode }, 'Professionnel'), { code: 'INVALID_POSTAL_CODE' });
  }
});

test('Un laboratoire exige un nom et un e-mail, son statut ne vient pas du formulaire', () => {
  assert.deepEqual(readSupplier({ name: ' Labo ', email: 'Contact@Labo.test', active: false }), {
    name: 'Labo', email: 'contact@labo.test', phone: null, address: null,
  });
  assert.throws(() => readSupplier({ email: 'contact@labo.test' }), { code: 'VALIDATION' });
  assert.throws(() => readSupplier({ name: 'Labo', email: 'non' }), { code: 'INVALID_EMAIL' });
  assert.throws(() => readSupplier(undefined), { code: 'VALIDATION' });
});

test('Les numéros RPPS et ADELI gardent leurs zéros initiaux', () => {
  const account = readAccount({ ...professional, supplierId: 5 }, false);
  assert.equal(account.email, 'lina.martin@gsb-demo.fr');
  assert.equal(account.professionalNumber, '00000000001');
  assert.equal(account.supplierId, null);
  const number = '000000002';
  assert.equal(readAccount({ ...professional, professionalNumber: number }, false).professionalNumber, number);
  assert.throws(() => readAccount({ ...professional, professionalNumber: '0000000000' }, false), { code: 'INVALID_NUMBER' });
});

test('Le rattachement à un laboratoire est obligatoire pour un fournisseur', () => {
  const supplier = { ...professional, role: 'Fournisseur' };
  assert.throws(() => readAccount(supplier, false), { code: 'INVALID_ID' });
  const result = readAccount({ ...supplier, supplierId: '4' }, false);
  assert.equal(result.supplierId, 4);
  assert.equal(result.profession, undefined);
  for (const invalid of [null, 0, '1.2', '1e2', [4], -1, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => readId(invalid), { code: 'INVALID_ID' });
  }
});

test('La limite bcrypt se mesure en octets, même avec des caractères accentués', () => {
  const prefix = 'Az1!';
  assert.doesNotThrow(() => checkPassword(prefix + 'é'.repeat(34)));
  assert.throws(() => checkPassword(prefix + 'é'.repeat(35)), { code: 'RULES' });
  assert.throws(() => checkPassword(prefix), { code: 'RULES' });
  assert.throws(() => checkPassword('sans-majuscule123'), { code: 'RULES' });
  assert.throws(() => readAccount(professional, true), { code: 'RULES' });
  assert.doesNotThrow(() => readAccount({ ...professional, temporaryPassword: prefix + 'a'.repeat(8) }, true));
});
