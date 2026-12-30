import { api } from '../../utils/api.js';
import { ROLES } from '../auth/roles.js';

export const VAT_RATES = [2.1, 5.5, 10, 20];
export const LIMITS = { name: 120, format: 80, description: 1000, stock: 100000, priceHt: 100000 };

// Contrôle les champs d'un produit. Renvoie un objet { champ: message } (vide si tout va bien).
export function validateProduct(input, { requireImage, validateStock, categories, laboratories }) {
  const found = {};
  const text = (value) => String(value ?? '').trim();

  if (!text(input.name)) found.name = 'Saisissez le nom du produit.';
  else if (text(input.name).length > LIMITS.name) found.name = `${LIMITS.name} caractères maximum.`;
  if (!text(input.format)) found.format = 'Saisissez le conditionnement (ex. : Boîte de 16 comprimés).';
  else if (text(input.format).length > LIMITS.format) found.format = `${LIMITS.format} caractères maximum.`;
  if (!text(input.description)) found.description = 'Saisissez une description.';
  else if (text(input.description).length > LIMITS.description) found.description = `${LIMITS.description} caractères maximum.`;
  if (!categories.some((category) => category.id === Number(input.categoryId))) found.categoryId = 'Choisissez une catégorie.';

  if (laboratories && !laboratories.some(item => item.id === Number(input.laboratoryId))) {
    found.laboratoryId = 'Choisissez un fournisseur.';
  }

  const price = Number(input.priceHt);
  if (!Number.isFinite(price) || price <= 0 || price > LIMITS.priceHt || !/^\d+(\.\d{1,2})?$/.test(input.priceHt)) {
    found.priceHt = 'Prix HT positif jusqu’à 100 000 €, avec au plus deux décimales.';
  }
  if (!VAT_RATES.includes(Number(input.vatRate))) found.vatRate = 'Choisissez un taux de TVA.';

  if (validateStock) {
    const stock = Number(input.stock);
    if (!text(input.stock) || !Number.isInteger(stock) || stock < 0 || stock > LIMITS.stock) found.stock = 'Saisissez un stock entier, 0 ou plus.';
  }
  if (requireImage && !input.image) found.image = 'Ajoutez une image du produit.';

  return found;
}

export function listAllProducts() {
  return api('/admin/products');
}

export function listSupplierProducts() {
  return api('/supplier/products');
}

export const REASON_MAX = 150;

// Mêmes opérations pour les deux profils. Le serveur limite le fournisseur à ses propres produits (RG14).
function productsPath(role) {
  return role === ROLES.admin ? '/admin/products' : '/supplier/products';
}

export function adjustStock(product, delta, reason, role) {
  return api(`${productsPath(role)}/${product.id}/stock`, {
    method: 'POST', body: { delta, reason, stockBefore: product.stock },
  });
}

export function listStockMovements(id, role) {
  return api(`${productsPath(role)}/${id}/stock`);
}

// Le serveur détermine le laboratoire du fournisseur à partir de sa session.
export function saveProduct(productId, values, role) {
  const admin = role === ROLES.admin;
  const path = productsPath(role);
  const body = new FormData();
  for (const key of ['name', 'format', 'description', 'categoryId', 'priceHt', 'vatRate']) {
    body.append(key, values[key]);
  }
  if (admin) body.append('laboratoryId', values.laboratoryId);
  if (productId) body.append('revision', values.revision);
  else body.append('stock', values.stock);
  if (values.file) body.append('image', values.file);

  return productId
    ? api(`${path}/${productId}`, { method: 'PUT', body })
    : api(path, { method: 'POST', body });
}
