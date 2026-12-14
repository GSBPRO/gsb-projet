import { readId } from '../auth/validators.js';
import * as users from './userService.js';

export async function list(req, res) {
  res.json(await users.listUsers(req.query));
}

export async function create(req, res) {
  const account = await users.createUser(req.user.id, req.body);
  res.status(201).json(account);
}

export async function update(req, res) {
  res.json(await users.updateUser(req.user.id, readId(req.params.id), req.body));
}

export async function setActive(req, res) {
  res.json(await users.setUserActive(req.user.id, readId(req.params.id), req.body?.active));
}

export async function remove(req, res) {
  await users.deleteUser(req.user.id, readId(req.params.id));
  res.sendStatus(204);
}
