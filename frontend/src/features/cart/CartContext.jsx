import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ROLES } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import * as service from './cartService.js';

export const CartContext = createContext(null);
const EMPTY_CART = { items: [], lines: [], totals: { ht: 0, vat: 0, ttc: 0, vatByRate: [] } };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const enabled = user?.role === ROLES.professional && !user.mustChangePassword;
  // Changer de compte écarte immédiatement l'ancien panier et ses requêtes en cours.
  return <AccountCart key={enabled ? user.id : 'none'} enabled={enabled}>{children}</AccountCart>;
}

function AccountCart({ enabled, children }) {
  const { pathname } = useLocation();
  const [cart, setCart] = useState(EMPTY_CART);
  const [status, setStatus] = useState(enabled ? 'loading' : 'success');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pendingRead = useRef(null);
  const writing = useRef(false);

  const reload = useCallback(async () => {
    if (!enabled || writing.current) return;
    pendingRead.current?.abort();
    const controller = new AbortController();
    pendingRead.current = controller;
    setStatus('loading');
    setError('');
    try {
      const updated = await service.loadCart(controller.signal);
      if (controller.signal.aborted) return;
      setCart(updated);
      setStatus('success');
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(failure.message);
      setStatus('error');
    }
  }, [enabled]);

  // Le stock et les prix ont pu changer depuis l'ajout ou dans un autre onglet.
  const review = pathname === '/panier' || pathname === '/commande' ? pathname : '';
  useEffect(() => {
    reload();
    return () => pendingRead.current?.abort();
  }, [reload, review]);

  async function save(change) {
    if (!enabled || writing.current) return false;
    writing.current = true;
    pendingRead.current?.abort();
    setSaving(true);
    setError('');
    try {
      setCart(await change());
      setStatus('success');
      return true;
    } catch (failure) {
      setError(failure.message);
      if (status === 'loading') setStatus('error');
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  // La transaction a déjà vidé le panier. Un DELETE ici risquerait
  // de supprimer des articles ajoutés entre-temps dans un autre onglet.
  function orderPlaced() {
    pendingRead.current?.abort();
    setCart(EMPTY_CART);
  }

  const value = {
    ...cart,
    itemCount: cart.items.reduce((count, item) => count + item.quantity, 0),
    status, error, busy: saving || status === 'loading', reload, orderPlaced,
    addItem: (id, quantity = 1) => save(() => service.addItem(id, quantity)),
    setQuantity: (id, quantity) => save(() => service.setQuantity(id, quantity)),
    removeItem: (id) => save(() => service.removeItem(id)),
    clear: () => save(service.clearCart),
    adjustStock: () => save(service.adjustStock),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
