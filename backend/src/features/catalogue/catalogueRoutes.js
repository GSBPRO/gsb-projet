import { Router } from 'express';
import { requireRole } from '../../middlewares/auth.js';
import * as controller from './catalogueController.js';
import { parseProduct } from './imageUpload.js';

// app.js vérifie déjà la session des trois profils pour les routes de ce module.
export const catalogueRoutes = Router();
const admin = requireRole('Administrateur');
const supplier = requireRole('Fournisseur');

catalogueRoutes.get('/categories', controller.activeCategories);
catalogueRoutes.get('/catalogue', controller.catalogue);
catalogueRoutes.get('/catalogue/images/:id', controller.image);
catalogueRoutes.get('/catalogue/:id', controller.detail);

catalogueRoutes.get('/admin/categories', admin, controller.allCategories);
catalogueRoutes.post('/admin/categories', admin, controller.saveCategory);
catalogueRoutes.patch('/admin/categories/:id', admin, controller.saveCategory);

catalogueRoutes.get('/admin/products', admin, controller.adminProducts);
catalogueRoutes.post('/admin/products', admin, parseProduct, controller.saveProduct);
catalogueRoutes.put('/admin/products/:id', admin, parseProduct, controller.saveProduct);
catalogueRoutes.patch('/admin/products/:id/active', admin, controller.setActive);
catalogueRoutes.delete('/admin/products/:id', admin, controller.remove);
catalogueRoutes.post('/admin/products/:id/review', admin, controller.review);
catalogueRoutes.get('/admin/products/:id/stock', admin, controller.stockHistory);
catalogueRoutes.post('/admin/products/:id/stock', admin, controller.adjustStock);

catalogueRoutes.get('/supplier/products', supplier, controller.supplierProducts);
catalogueRoutes.post('/supplier/products', supplier, parseProduct, controller.saveProduct);
catalogueRoutes.put('/supplier/products/:id', supplier, parseProduct, controller.saveProduct);
catalogueRoutes.get('/supplier/products/:id/stock', supplier, controller.stockHistory);
catalogueRoutes.post('/supplier/products/:id/stock', supplier, controller.adjustStock);
