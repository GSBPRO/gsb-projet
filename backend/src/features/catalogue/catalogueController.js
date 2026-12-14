import { HttpError } from '../../errors/HttpError.js';
import * as service from './catalogueService.js';
import { readId, validId } from './productValidation.js';

export async function catalogue(req, res) {
  const { q = '', categorie, stock } = req.query;
  if (typeof q !== 'string' || q.length > 150 || ![undefined, '0', '1'].includes(stock)) {
    throw new HttpError(400, 'FILTER', 'Recherche ou filtre de stock incorrect.');
  }
  res.json(await service.listProducts({
    published: true,
    search: q.trim(),
    categoryId: categorie === undefined ? undefined : readId(categorie),
    inStock: stock === '1',
  }));
}

export async function detail(req, res) {
  res.json(await service.detail(readId(req.params.id)));
}

export async function image(req, res) {
  const bytes = await service.image(readId(req.params.id), req.user);
  res.set('Cache-Control', 'private, no-store').type('image/webp').send(bytes);
}

export async function activeCategories(req, res) {
  res.json(await service.listCategories(false));
}

export async function allCategories(req, res) {
  res.json(await service.listCategories(true));
}

export async function suppliers(req, res) {
  res.json(await service.listSuppliers());
}

export async function adminProducts(req, res) {
  res.json(await service.listProducts({}));
}

export async function supplierProducts(req, res) {
  const { supplierId } = req.user;
  if (!validId(supplierId)) throw new HttpError(403, 'NO_SUPPLIER', 'Aucun laboratoire associé au compte.');
  res.json(await service.listProducts({ supplierId }));
}

export async function saveProduct(req, res) {
  const id = req.params.id ? readId(req.params.id) : null;
  const product = await service.saveProduct(id, req.body ?? {}, req.file, req.user);
  res.status(id ? 200 : 201).json(product);
}

export async function setActive(req, res) {
  await service.setActive(readId(req.params.id), req.body?.active, req.user);
  res.sendStatus(204);
}

export async function remove(req, res) {
  await service.removeProduct(readId(req.params.id), req.user);
  res.sendStatus(204);
}

export async function review(req, res) {
  await service.reviewProduct(readId(req.params.id), req.body ?? {}, req.user);
  res.sendStatus(204);
}

export async function adjustStock(req, res) {
  res.json(await service.adjustStock(readId(req.params.id), req.body ?? {}, req.user));
}

export async function stockHistory(req, res) {
  res.json(await service.stockHistory(readId(req.params.id)));
}

export async function saveCategory(req, res) {
  const id = req.params.id ? readId(req.params.id) : null;
  const category = await service.saveCategory(id, req.body ?? {}, req.user);
  res.status(id ? 200 : 201).json(category);
}
