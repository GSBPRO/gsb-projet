import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { ADMIN } from '../auth/validators.js';
import * as suppliers from './supplierController.js';

// Les laboratoires partenaires. Leurs comptes de connexion se gèrent dans features/users.
export const supplierRoutes = Router();
supplierRoutes.use(requireAuth, requireRole(ADMIN));
supplierRoutes.get('/', suppliers.list);
supplierRoutes.post('/', suppliers.create);
supplierRoutes.put('/:id', suppliers.update);
supplierRoutes.patch('/:id/active', suppliers.setActive);
supplierRoutes.delete('/:id', suppliers.remove);
