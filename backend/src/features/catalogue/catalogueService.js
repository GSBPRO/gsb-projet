import { pool, transaction } from '../../config/database.js';
import { logAdminAction } from '../../config/logger.js';
import { HttpError } from '../../errors/HttpError.js';
import { priceWithTax } from '../orders/price.js';
import * as db from './catalogueRepository.js';
import { encodePhoto } from './imageUpload.js';
import { cleanText, invalidForm, numberValue, productFields } from './productValidation.js';

function notFound() {
  return new HttpError(404, 'NOT_FOUND', 'Produit introuvable.');
}

function assertVersion(expected, product) {
  // Deux onglets peuvent présenter des versions différentes d'une même proposition.
  if (expected !== undefined && numberValue(expected) !== product.revision) {
    throw new HttpError(409, 'STALE_PRODUCT', 'Cette fiche a changé. Rechargez la page pour consulter la dernière version.');
  }
}

function priced(product) {
  return { ...product, priceTtc: priceWithTax(product.priceHt, product.vatRate) };
}

export function listCategories(includeInactive) {
  return db.categories(pool, includeInactive);
}

export function listProducts(filters) {
  return transaction(async connection => {
    const products = await db.products(connection, filters);
    const categories = await db.categories(connection, !filters.published);
    const laboratories = filters.supplierId ? [] : await db.suppliers(connection, !filters.published);
    return { products: products.map(priced), categories, laboratories };
  });
}

export function detail(id) {
  return transaction(async connection => {
    const [product] = await db.products(connection, { id, published: true });
    if (!product) throw notFound();
    const images = await db.gallery(connection, id);
    const categories = await db.categories(connection);
    const suppliers = await db.suppliers(connection);
    return {
      ...priced(product), images,
      category: categories.find(category => category.id === product.categoryId),
      laboratory: suppliers.find(supplier => supplier.id === product.laboratoryId),
    };
  });
}

export async function image(id, user) {
  const buffer = await db.uploadedImage(id, user);
  if (!buffer) throw notFound();
  return buffer;
}

// RG14 : un fournisseur n'atteint que les produits de son laboratoire. Les autres lui semblent inexistants.
async function ownedProduct(connection, id, user) {
  const [product] = await db.products(connection, { id });
  if (!product || (user.role === 'Fournisseur' && product.laboratoryId !== user.supplierId)) throw notFound();
  return product;
}

async function currentProduct(connection, id, user) {
  if (!await db.lockProduct(connection, id)) throw notFound();
  return ownedProduct(connection, id, user);
}

export async function saveProduct(id, body, file, user) {
  const isSupplier = user.role === 'Fournisseur';
  const fields = productFields(body, user, !id, Boolean(file));
  const photo = await encodePhoto(file);
  const product = await transaction(async connection => {
    const previous = id ? await currentProduct(connection, id, user) : null;
    if (previous) assertVersion(body.revision, previous);

    const valid = await db.validReferences(connection, fields.categoryId, fields.laboratoryId);
    if (!valid.category && fields.categoryId !== previous?.categoryId) {
      throw invalidForm({ categoryId: 'Choisissez une catégorie active.' });
    }
    if (!valid.supplier) throw invalidForm({ laboratoryId: 'Laboratoire indisponible.' });

    let savedId = id;
    if (!previous) {
      savedId = await db.insertProduct(connection, {
        ...fields, validationStatus: isSupplier ? 'En attente' : 'Accepté',
      });
    } else {
      const changed = photo || Object.keys(fields).some(key => fields[key] !== previous[key]);
      if (!changed) return previous;
      // RG15 : une modification fournisseur invalide la précédente décision administrative.
      await db.editProduct(connection, id, fields, isSupplier);
    }
    if (photo) await db.replaceImage(connection, savedId, fields.name, (previous?.revision ?? 0) + 1, photo);
    const [saved] = await db.products(connection, { id: savedId });
    return saved;
  });
  if (!isSupplier) {
    await logAdminAction({
      adminId: user.id, targetType: 'PRODUIT', targetId: product.id,
      action: id ? 'PRODUIT_MODIFIE' : 'PRODUIT_CREE',
    });
  }
  return priced(product);
}

// Le journal ne concerne que les administrateurs. L'auteur d'un mouvement de stock est gardé dans MOUVEMENT_STOCK.
async function productAction(id, user, action, work) {
  const result = await transaction(async connection => {
    const product = await currentProduct(connection, id, user);
    return work(connection, product);
  });
  if (user.role === 'Administrateur') {
    await logAdminAction({ adminId: user.id, targetType: 'PRODUIT', targetId: id, action });
  }
  return result;
}

export function setActive(id, active, user) {
  if (typeof active !== 'boolean') throw new HttpError(400, 'ACTIVE', 'État du produit invalide.');
  return productAction(id, user, active ? 'PRODUIT_ACTIVE' : 'PRODUIT_DESACTIVE',
    connection => db.setActive(connection, id, active));
}

export function removeProduct(id, user) {
  return productAction(id, user, 'PRODUIT_SUPPRIME', async connection => {
    try {
      await db.remove(connection, id);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw new HttpError(409, 'PRODUCT_USED', 'Une commande, un panier ou un mouvement utilise ce produit. Désactivez-le pour le retirer du catalogue.');
      }
      throw error;
    }
  });
}

export function reviewProduct(id, { decision, reason, revision }, user) {
  if (!['accept', 'refuse'].includes(decision)) throw new HttpError(400, 'DECISION', 'Décision inconnue.');
  const accept = decision === 'accept';
  const refusal = accept ? null : cleanText(reason);
  if (!accept && (!refusal || refusal.length > 200)) {
    throw new HttpError(400, 'REASON', 'Motif de refus obligatoire, 200 caractères maximum.');
  }
  return productAction(id, user, accept ? 'PRODUIT_ACCEPTE' : 'PRODUIT_REFUSE', async (connection, product) => {
    assertVersion(revision, product);
    if (product.validationStatus !== 'En attente') {
      throw new HttpError(409, 'ALREADY_REVIEWED', 'Cette proposition a déjà été examinée.');
    }
    await db.review(connection, id, accept ? 'Accepté' : 'Refusé', refusal);
  });
}

export function adjustStock(id, body, user) {
  const delta = numberValue(body.delta);
  const reason = cleanText(body.reason);
  if (!Number.isSafeInteger(delta) || !delta) throw new HttpError(400, 'DELTA', 'Quantité entière non nulle obligatoire.');
  if (!reason || reason.length > 150) throw new HttpError(400, 'REASON', 'Motif obligatoire, 150 caractères maximum.');
  return productAction(id, user, 'STOCK_AJUSTE', async (connection, product) => {
    if (body.stockBefore !== undefined && numberValue(body.stockBefore) !== product.stock) {
      throw new HttpError(409, 'STALE_STOCK', 'Le stock a changé. Rechargez la fiche avant un nouvel ajustement.');
    }
    const stock = product.stock + delta;
    if (stock < 0 || stock > 2147483647) {
      throw new HttpError(400, 'DELTA', `Ajustement impossible. Stock actuel de ${product.stock} unités.`);
    }
    await db.recordAdjustment(connection, id, delta, reason, user.id);
    return { stock };
  });
}

export async function stockHistory(id, user) {
  await ownedProduct(pool, id, user);
  return db.stockHistory(id);
}

export async function saveCategory(id, body, user) {
  const name = body.name === undefined ? null : cleanText(body.name);
  const active = body.active === undefined ? null : body.active;
  if ((!id || name !== null) && (!name || name.length > 60)) {
    throw new HttpError(400, 'NAME', 'Nom obligatoire, 60 caractères maximum.');
  }
  if ((body.active !== undefined && typeof active !== 'boolean') || (!name && active === null)) {
    throw new HttpError(400, 'ACTIVE', 'État de la catégorie invalide.');
  }
  let savedId = id;
  try {
    if (!id) savedId = await db.addCategory(name);
    else if (!await db.editCategory(id, name, active)) throw new HttpError(404, 'NOT_FOUND', 'Catégorie inconnue.');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'NAME', 'Une catégorie porte déjà ce nom.');
    throw error;
  }
  await logAdminAction({
    adminId: user.id, targetType: 'CATEGORIE', targetId: savedId,
    action: id ? 'CATEGORIE_MODIFIEE' : 'CATEGORIE_CREEE',
  });
  return { id: savedId };
}
