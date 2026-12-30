import assert from 'node:assert/strict';
import { randomBytes, randomInt } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcrypt';
import request from 'supertest';

const enabled = process.env.DB_NAME === 'gsb_test';
const makePassword = () => 'Gs!9' + randomBytes(10).toString('hex');

test('Comptes et révocation des sessions MySQL', { skip: enabled ? false : 'npm run test:api avec .env.test' }, async (t) => {
  const { app } = await import('../src/app.js');
  const { pool, transaction } = await import('../src/config/database.js');
  const tag = randomBytes(8).toString('hex');
  const emails = ['admin', 'premier', 'second'].map((name) => `${name}-${tag}@example.test`);
  const admin = request.agent(app);
  const client = request.agent(app);
  const otherSession = request.agent(app);
  const provisional = makePassword();
  const personal = makePassword();

  const anonymous = await client.get('/api/auth/session').expect(200);
  assert.deepEqual(anonymous.body, { user: null });

  t.after(async () => {
    try {
      await transaction(async (connection) => {
        await connection.query(
          'DELETE p FROM PROFESSIONNEL_SANTE p JOIN UTILISATEUR u USING(id_utilisateur) WHERE u.email IN (?)',
          [emails],
        );
        await connection.query('DELETE FROM UTILISATEUR WHERE email IN (?)', [emails]);
      });
    } finally {
      await pool.end();
    }
  });

  const [adminRow] = await pool.execute(
    `INSERT INTO UTILISATEUR(email, mot_de_passe_hash, prenom, nom, type_compte, doit_changer_mdp)
     VALUES (?, ?, 'Camille', 'Test', 'Administrateur', 0)`,
    [emails[0], await bcrypt.hash(provisional, 10)],
  );
  await admin.post('/api/auth/login').send({ email: emails[0], password: provisional }).expect(200);
  const adminPath = '/api/admin/users/' + adminRow.insertId;
  await admin.patch(adminPath + '/active').send({ active: false }).expect(409);
  await admin.delete(adminPath).expect(409);

  // La seconde création échoue après l'insertion du compte, au moment de créer son profil.
  const profile = {
    firstName: 'Lina', lastName: 'Test', role: 'Professionnel', profession: 'Pharmacienne',
    professionalNumber: String(randomInt(10000000000, 99999999999)), temporaryPassword: provisional,
  };
  const creation = await admin.post('/api/admin/users').send({ ...profile, email: emails[1] }).expect(201);
  const userPath = '/api/admin/users/' + creation.body.id;
  await admin.post('/api/admin/users').send({ ...profile, email: emails[2] }).expect(409);
  const users = await admin.get('/api/admin/users').query({ q: tag }).expect(200);
  assert.equal(users.body.length, 2);
  assert.doesNotMatch(users.text, /passwordHash|mot_de_passe_hash|temporaryPassword/);

  const login = (agent, password) => agent.post('/api/auth/login').send({ email: emails[1], password });
  const firstLogin = await login(client, provisional).expect(200);
  const session = await client.get('/api/auth/session').expect(200);
  assert.equal(session.body.user.id, creation.body.id);
  await login(otherSession, provisional).expect(200);
  const oldCookie = firstLogin.headers['set-cookie'][0].split(';')[0];
  await client.put('/api/auth/password').send({ currentPassword: provisional, newPassword: personal }).expect(200);
  await client.get('/api/me').expect(200);
  await otherSession.get('/api/auth/me').expect(401);
  await request(app).get('/api/auth/me').set('Cookie', oldCookie).expect(401);

  await t.test('Un panier rempli empêche le changement de rôle et la suppression du compte', async () => {
    await client.put('/api/cart/items/5').send({ quantity: 2 }).expect(200);
    const change = await admin.put(userPath).send({ role: 'Fournisseur', supplierId: 1 }).expect(409);
    const deletion = await admin.delete(userPath).expect(409);
    assert.equal(change.body.error.code, 'CART_NOT_EMPTY');
    assert.equal(deletion.body.error.code, 'CART_NOT_EMPTY');
    assert.equal((await client.get('/api/me').expect(200)).body.role, 'Professionnel');
    assert.deepEqual((await client.get('/api/cart').expect(200)).body.items, [{ productId: 5, quantity: 2 }]);
  });

  await t.test('Le professionnel enregistre son adresse, sans pouvoir changer son identité', async () => {
    await client.put('/api/me').send({ address: '1 rue Exemple', postalCode: '75001', city: 'Paris', lastName: 'Autre' }).expect(200);
    const { body } = await client.get('/api/me').expect(200);
    assert.deepEqual([body.address, body.postalCode, body.city, body.lastName], ['1 rue Exemple', '75001', 'Paris', 'Test']);
  });

  // Une réactivation ne doit jamais rouvrir les anciennes sessions.
  await admin.patch(userPath + '/active').send({ active: false }).expect(200);
  await login(otherSession, personal).expect(401);
  await admin.patch(userPath + '/active').send({ active: true }).expect(200);
  await client.get('/api/auth/me').expect(401);
  await login(client, personal).expect(200);
  assert.deepEqual((await client.get('/api/cart').expect(200)).body.items, [{ productId: 5, quantity: 2 }]);
  await client.delete('/api/cart').expect(200);
  await admin.put(userPath).send({ role: 'Fournisseur', supplierId: 1 }).expect(200);
  await client.get('/api/auth/me').expect(401);
  const supplier = await login(client, personal).expect(200);
  assert.equal(supplier.body.supplierId, 1);
  assert.equal(supplier.body.professionalId, null);
  await admin.delete(userPath).expect(204);
  await client.get('/api/auth/me').expect(401);
});
