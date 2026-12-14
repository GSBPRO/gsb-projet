import { createHash } from 'node:crypto';
import { pool, transaction } from '../../config/database.js';
import { HttpError } from '../../errors/HttpError.js';
import * as carts from './cartRepository.js';
import { validateQuantity } from './orderRules.js';
import { priceWithTax, totalsFor } from './price.js';

export function describeCart(rows) {
  const lines = rows.map((row) => {
    // Une proposition mise en attente après l'ajout ne doit pas dévoiler
    // son nouveau prix ou sa nouvelle fiche. Elle peut encore être retirée.
    const product = row.sellable ? {
      id: row.productId, name: row.name, image: row.image,
      format: row.format, brand: row.brand, laboratoryId: row.laboratoryId,
      priceHt: Number(row.priceHt), vatRate: Number(row.vatRate), stock: row.stock,
      priceTtc: priceWithTax(row.priceHt, row.vatRate),
    } : {
      id: row.productId, name: 'Produit indisponible', stock: 0,
      priceHt: 0, vatRate: 0, priceTtc: 0, unavailable: true,
    };
    return {
      productId: row.productId,
      quantity: row.quantity,
      product,
      laboratory: row.sellable ? { id: row.laboratoryId, name: row.laboratory } : null,
    };
  });

  // Un changement de laboratoire impose de relire le récapitulatif,
  // même si le nom du produit et son prix restent identiques.
  const snapshot = lines.map(({ product, quantity }) => [
    product.id, quantity, product.name, product.format, product.laboratoryId, product.priceHt, product.vatRate,
  ]);
  return {
    items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
    lines,
    totals: totalsFor(lines.map(({ product, quantity }) => ({ ...product, quantity }))),
    cartVersion: createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'),
  };
}

export async function getCart(professionalId, connection = pool) {
  return describeCart(await carts.cartRows(connection, professionalId));
}

async function editCart(professionalId, change) {
  return transaction(async (connection) => {
    const cartId = await carts.lockCart(connection, professionalId);
    await change(connection, cartId);
    return getCart(professionalId, connection);
  });
}

export function changeQuantity(professionalId, productId, quantity, increment) {
  validateQuantity(quantity);
  return editCart(professionalId, async (connection, cartId) => {
    const product = await carts.lockProduct(connection, cartId, productId);
    if (!product?.sellable) {
      throw new HttpError(404, 'PRODUCT_UNAVAILABLE', 'Ce produit n’est plus disponible.');
    }
    const next = increment ? product.quantity + quantity : quantity;
    validateQuantity(next);
    if (next > product.stock) {
      throw new HttpError(409, 'STOCK', 'Stock insuffisant. Il reste ' + product.stock + ' unité(s).');
    }
    await carts.writeQuantity(connection, cartId, productId, next);
  });
}

export function removeItem(professionalId, productId) {
  return editCart(professionalId, (connection, cartId) => carts.removeItem(connection, cartId, productId));
}

export function clearCart(professionalId) {
  return editCart(professionalId, carts.emptyCart);
}

export function adjustStock(professionalId) {
  return editCart(professionalId, async (connection, cartId) => {
    const rows = await carts.cartRows(connection, professionalId, true);
    for (const row of rows) {
      if (!row.sellable || row.stock === 0) {
        await carts.removeItem(connection, cartId, row.productId);
      } else if (row.stock < row.quantity) {
        await carts.writeQuantity(connection, cartId, row.productId, row.stock);
      }
    }
  });
}
