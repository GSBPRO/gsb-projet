import assert from 'node:assert/strict';
import { randomBytes, randomInt } from 'node:crypto';
import { test } from 'node:test';
import bcrypt from 'bcrypt';
import request from 'supertest';
import sharp from 'sharp';

// Le jeu d'essai utilise deux laboratoires et une catégorie du seed. Les comptes,
// le produit et les commandes de chaque exécution sont privés à ce test.
const enabled = process.env.DB_NAME === 'gsb_test';
const password = () => 'Gs!9' + randomBytes(10).toString('hex');

test('Recette GSB sur MySQL', { skip: enabled ? false : 'npm run test:api avec .env.test' }, async (t) => {
  const { app } = await import('../src/app.js');
  const { pool, transaction } = await import('../src/config/database.js');
  const tag = randomBytes(6).toString('hex');
  const email = name => name + '-' + tag + '@example.test';
  const provisional = password();
  const address = '8 rue de la Démonstration, Paris';
  const productName = 'Article ' + tag;
  const emails = ['admin', 'labo', 'client', 'autre'].map(email);
  const admin = request.agent(app);
  const supplier = request.agent(app);
  const client = request.agent(app);
  const other = request.agent(app);

  t.after(async () => {
    try {
      await transaction(async db => {
        await db.query(
          'DELETE c FROM COMMANDE c JOIN PROFESSIONNEL_SANTE p USING(id_professionnel) ' +
          'JOIN UTILISATEUR u USING(id_utilisateur) WHERE u.email IN (?)', [emails]);
        await db.query(
          'DELETE p FROM PROFESSIONNEL_SANTE p JOIN UTILISATEUR u USING(id_utilisateur) WHERE u.email IN (?)', [emails]);
        await db.query(
          'DELETE m FROM MOUVEMENT_STOCK m JOIN PRODUIT p USING(id_produit) WHERE p.nom = ?', [productName]);
        await db.execute('DELETE FROM PRODUIT WHERE nom = ?', [productName]);
        await db.query('DELETE FROM UTILISATEUR WHERE email IN (?)', [emails]);
        await db.execute('DELETE FROM FOURNISSEUR WHERE email_contact = ?', [email('partenaire')]);
      });
    } finally {
      await pool.end();
    }
  });

  const hash = await bcrypt.hash(provisional, 10);
  await pool.execute(
    `INSERT INTO UTILISATEUR(email, mot_de_passe_hash, prenom, nom, type_compte, doit_changer_mdp, id_fournisseur)
     VALUES (?, ?, 'Camille', 'Test', 'Administrateur', 0, NULL), (?, ?, 'Marc', 'Test', 'Fournisseur', 0, 1)`,
    [email('admin'), hash, email('labo'), hash]);
  function login(agent, name, secret = provisional) {
    return agent.post('/api/auth/login').send({ email: email(name), password: secret }).expect(200);
  }
  await request(app).get('/api/health').expect(200);
  await request(app).get('/api/auth/session').expect(200, { user: null });
  await request(app).get('/api/cart').expect(401);
  await login(admin, 'admin');
  assert.equal((await admin.get('/api/auth/session')).body.user.role, 'Administrateur');
  await login(supplier, 'labo');
  const personalPassword = password();
  for (const [agent, name] of [[client, 'client'], [other, 'autre']]) {
    const body = {
      firstName: 'Lina', lastName: 'Test', email: email(name), role: 'Professionnel',
      profession: 'Pharmacien', professionalNumber: String(randomInt(10000000000, 99999999999)),
      temporaryPassword: provisional,
    };
    await admin.post('/api/admin/users').send(body).expect(201);
    const initial = await login(agent, name);
    assert.equal(initial.body.mustChangePassword, true);
    assert.match(initial.headers['set-cookie'][0], /HttpOnly/i);
    assert.match(initial.headers['set-cookie'][0], /SameSite=Strict/i);
    await agent.get('/api/catalogue').expect(403);
    const changed = await agent.put('/api/auth/password')
      .send({ currentPassword: provisional, newPassword: personalPassword }).expect(200);
    assert.equal(changed.body.mustChangePassword, false);
  }

  await t.test('Les trois profils consultent le catalogue, seul l’administrateur gère les comptes', async () => {
    for (const agent of [client, supplier, admin]) await agent.get('/api/catalogue').expect(200);
    await client.get('/api/admin/users').expect(403);
    await supplier.get('/api/admin/orders').expect(403);
    await supplier.get('/api/cart').expect(403);
    await client.put('/api/me').send({ phone: '0102030405', role: 'Administrateur' }).expect(200);
    assert.equal((await client.get('/api/me')).body.role, 'Professionnel');
    await client.get('/api/catalogue/1').expect(200).expect(res => assert.equal(res.body.images.length, 4));
  });

  const photo = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#31516b' } })
    .png().toBuffer();
  const created = await supplier.post('/api/supplier/products')
    .field('name', productName).field('format', 'Boîte').field('description', 'Article de démonstration')
    .field('categoryId', '1').field('priceHt', '10.05').field('vatRate', '10').field('stock', '4')
    .attach('image', photo, 'article.png').expect(201);
  const id = created.body.id;
  const detail = '/api/catalogue/' + id;
  const management = '/api/admin/products/' + id;
  const item = '/api/cart/items/' + id;
  const stock = async () => (await client.get(detail).expect(200)).body.stock;
  const checkout = (cartVersion) => client.post('/api/orders').send({ address, cartVersion });

  await t.test('Une proposition reste privée avant la décision de l’administrateur', async () => {
    await client.get(detail).expect(404);
    await client.post(management + '/review').send({ decision: 'accept' }).expect(403);
    await admin.post(management + '/review').send({ decision: 'accept' }).expect(204);
    const { body } = await client.get(detail).expect(200);
    assert.equal(body.priceTtc, 11.06);
    await client.get(body.images[0].src).expect('Content-Type', /image\/webp/).expect(200);
    const filtered = await client.get('/api/catalogue').query({ q: tag, stock: 1, categorie: 1 }).expect(200);
    assert.deepEqual(filtered.body.products.map(p => p.id), [id]);
  });

  await t.test('Le fournisseur ajuste son stock sans nouvelle validation, jamais celui d’un autre laboratoire', async () => {
    const own = '/api/supplier/products/' + id + '/stock';
    const { body: catalogue } = await client.get('/api/catalogue').expect(200);
    const foreign = '/api/supplier/products/' + catalogue.products.find(p => p.laboratoryId !== 1).id + '/stock';
    await supplier.post(own).send({ delta: 2, reason: 'Livraison', stockBefore: 4 }).expect(200, { stock: 6 });
    await supplier.post(own).send({ delta: 1, reason: 'Page ancienne', stockBefore: 4 }).expect(409);
    await supplier.post(own).send({ delta: -7, reason: 'Trop' }).expect(400);
    await supplier.post(own).send({ delta: -2, reason: 'Retour' }).expect(200, { stock: 4 });
    assert.equal(await stock(), 4);
    assert.deepEqual((await supplier.get(own).expect(200)).body.map(m => m.stockAfter), [4, 6]);
    await supplier.post(foreign).send({ delta: 1, reason: 'Intrusion' }).expect(404);
    await supplier.get(foreign).expect(404);
    await client.post(own).send({ delta: 1, reason: 'Intrusion' }).expect(403);
  });

  await t.test('L’administrateur gère un laboratoire, sa désactivation masque ses produits', async () => {
    const path = '/api/admin/suppliers';
    const labo = { name: 'Laboratoire ' + tag, email: email('partenaire'), phone: '', address: '' };
    await supplier.get(path).expect(403);
    await supplier.post(path).send(labo).expect(403);
    const { body: { id: laboId } } = await admin.post(path).send(labo).expect(201);
    await admin.post(path).send(labo).expect(409);
    await admin.put(path + '/' + laboId).send({ ...labo, address: '2 rue du Test' }).expect(200);
    await admin.put(path + '/999999').send({ ...labo, email: email('inconnu') }).expect(404);
    assert.equal((await admin.get(path).expect(200)).body.find(l => l.id === laboId).address, '2 rue du Test');

    const { name, format, description, categoryId, priceHt, vatRate } = (await client.get(detail).expect(200)).body;
    const fiche = { name, format, description, categoryId, priceHt, vatRate };
    await admin.put(management).send({ ...fiche, laboratoryId: laboId }).expect(200);
    await admin.delete(path + '/' + laboId).expect(409);
    await admin.patch(path + '/' + laboId + '/active').send({ active: false }).expect(204);
    await client.get(detail).expect(404);
    await admin.patch(path + '/' + laboId + '/active').send({ active: true }).expect(204);
    await admin.put(management).send({ ...fiche, laboratoryId: 1 }).expect(200);
    await admin.delete(path + '/' + laboId).expect(204);
  });

  await client.put(item).send({ quantity: 2 }).expect(200);
  await client.post('/api/auth/logout').expect(204);
  await client.get('/api/auth/me').expect(401);
  await login(client, 'client', personalPassword);
  await t.test('Le panier persiste, les refus de paiement ou de stock ne créent aucune commande', async () => {
    assert.equal((await client.get('/api/cart')).body.totals.ttc, 22.12);
    await client.post('/api/orders').send({ address, simulateFailure: true }).expect(409);
    await client.post('/api/orders').send({ address, numeroCarte: 'champ interdit' }).expect(400);
    assert.equal(await stock(), 4);
    await admin.post(management + '/stock').send({ delta: -3, reason: 'Inventaire' }).expect(200);
    await checkout().expect(409);
    assert.equal(await stock(), 1);
    assert.equal((await client.get('/api/cart')).body.items[0].quantity, 2);
    assert.deepEqual((await client.get('/api/orders')).body, []);
    await admin.post(management + '/stock').send({ delta: 3, reason: 'Réassort' }).expect(200);
  });

  const attempts = await Promise.all([checkout(), checkout()]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [201, 409]);
  const order = attempts.find(r => r.status === 201).body;
  const orderPath = '/api/orders/' + order.id;
  const adminPath = '/api/admin/orders/' + order.id;
  await t.test('Double validation, débit unique, prix et historique privés', async () => {
    assert.equal(order.paymentStatus, 'Réussi');
    assert.equal(order.totals.ht, 20.10);
    assert.equal(order.totals.ttc, 22.12);
    assert.equal(await stock(), 2);
    assert.deepEqual((await client.get('/api/cart')).body.items, []);
    assert.equal((await client.get(orderPath)).body.reference, order.reference);
    await other.get(orderPath).expect(404);
    assert.deepEqual((await other.get('/api/orders')).body, []);
  });

  await t.test('La livraison avance dans l’ordre et exclut une annulation tardive', async () => {
    for (const deliveryStep of ['Expédiée', 'Livrée']) {
      await admin.put(adminPath).send({ status: 'Validée', deliveryStep }).expect(200);
      assert.equal((await client.get(orderPath)).body.deliveryStep, deliveryStep);
      await admin.put(adminPath).send({ status: 'Annulée' }).expect(409);
    }
  });

  await t.test('Deux annulations avant expédition rendent le stock une seule fois', async () => {
    await client.post(item).send({ quantity: 1 }).expect(200);
    const second = await checkout().expect(201);
    assert.equal(await stock(), 1);
    for (let i = 0; i < 2; i++) {
      await admin.put('/api/admin/orders/' + second.body.id).send({ status: 'Annulée' }).expect(200);
    }
    assert.equal(await stock(), 2);
    const { body: cancelled } = await client.get('/api/orders/' + second.body.id).expect(200);
    assert.equal(cancelled.status, 'Annulée');
    assert.equal(cancelled.deliveryStep, null);
    assert.equal(cancelled.trackingNumber, null);
    assert.equal(cancelled.history.filter(event => event.status === 'Annulée').length, 1);
  });

  await t.test('Un changement de laboratoire au même prix impose de relire le panier avant paiement', async () => {
    const { body: before } = await client.post(item).send({ quantity: 1 }).expect(200);
    assert.equal(before.lines[0].laboratory.id, 1);
    const { name, format, description, categoryId, priceHt, vatRate, revision } =
      (await client.get(detail).expect(200)).body;
    await admin.put(management).send({
      name, format, description, categoryId, priceHt, vatRate, revision, laboratoryId: 2,
    }).expect(200);

    const refused = await checkout(before.cartVersion).expect(409);
    assert.equal(refused.body.error.code, 'CART_CHANGED');
    assert.equal(await stock(), 2);
    assert.equal((await client.get('/api/orders').expect(200)).body.length, 2);

    const { body: refreshed } = await client.get('/api/cart').expect(200);
    assert.deepEqual(refreshed.items, before.items);
    assert.deepEqual(refreshed.totals, before.totals);
    assert.equal(refreshed.lines[0].product.format, format);
    assert.deepEqual(refreshed.lines[0].laboratory, { id: 2, name: 'Laboratoire Nova' });
    assert.notEqual(refreshed.cartVersion, before.cartVersion);
    await checkout(refreshed.cartVersion).expect(201);
    assert.equal(await stock(), 1);
  });
});
