import { useCallback } from 'react';
import useLoader from '../../utils/useLoader.js';
import { getOrder, listOrders } from './orderService.js';

export default function useOrders() {
  return useLoader(listOrders);
}

export function useOrder(orderId) {
  const load = useCallback(() => getOrder(orderId), [orderId]);
  return useLoader(load);
}
