import { Router } from 'express';
import { requireRole } from '../../middlewares/auth.js';
import * as controller from './orderController.js';

export const orderRoutes = Router();
const professional = [requireRole('Professionnel'), controller.checkProfessional];
const admin = requireRole('Administrateur');

orderRoutes.get('/cart', professional, controller.getCart);
orderRoutes.delete('/cart', professional, controller.clearCart);
orderRoutes.post('/cart/adjust-stock', professional, controller.adjustStock);
orderRoutes.post('/cart/items/:productId', professional, controller.changeQuantity);
orderRoutes.put('/cart/items/:productId', professional, controller.changeQuantity);
orderRoutes.delete('/cart/items/:productId', professional, controller.removeItem);

orderRoutes.post('/orders', professional, controller.createOrder);
orderRoutes.get('/orders', professional, controller.listOrders);
orderRoutes.get('/orders/:orderId', professional, controller.getOrder);

orderRoutes.get('/admin/orders', admin, controller.listAdminOrders);
orderRoutes.get('/admin/orders/:orderId', admin, controller.getAdminOrder);
orderRoutes.put('/admin/orders/:orderId', admin, controller.updateOrder);
