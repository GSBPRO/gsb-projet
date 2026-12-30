import { readId } from '../auth/validators.js';
import * as suppliers from './supplierService.js';

export async function list(req, res) {
  res.json(await suppliers.listSuppliers());
}

export async function create(req, res) {
  res.status(201).json(await suppliers.createSupplier(req.user.id, req.body));
}

export async function update(req, res) {
  res.json(await suppliers.updateSupplier(req.user.id, readId(req.params.id), req.body));
}

export async function setActive(req, res) {
  await suppliers.setSupplierActive(req.user.id, readId(req.params.id), req.body?.active);
  res.sendStatus(204);
}

export async function remove(req, res) {
  await suppliers.deleteSupplier(req.user.id, readId(req.params.id));
  res.sendStatus(204);
}
