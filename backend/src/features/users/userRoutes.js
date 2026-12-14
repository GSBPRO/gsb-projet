import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { ADMIN } from '../auth/validators.js';
import * as users from './userController.js';

export const userRoutes = Router();
userRoutes.use(requireAuth, requireRole(ADMIN));
userRoutes.get('/', users.list);
userRoutes.post('/', users.create);
userRoutes.put('/:id', users.update);
userRoutes.patch('/:id/active', users.setActive);
userRoutes.delete('/:id', users.remove);
