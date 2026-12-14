import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import CartLine from './CartLine.jsx';
import CartSummary from './CartSummary.jsx';
import { findStockIssues } from './cartService.js';
import useCart from './useCart.js';
import './CartPage.css';

export default function CartPage() {
  const {
    status, error, busy, reload, lines, totals, itemCount,
    setQuantity, removeItem, clear, adjustStock,
  } = useCart();

  return (
    <div className="cart-page" aria-busy={busy}>
      <h1 className="cart-page__title">Mon panier</h1>
      {status === 'loading' && <p className="cart-page__message">Chargement du panier…</p>}
      {error && (
        <div className="cart-page__message" role="alert">
          <p>{error}</p>
          <Button onClick={reload}>Actualiser le panier</Button>
        </div>
      )}
      {status === 'success' && lines.length === 0 && (
        <div className="cart-page__message">
          <p>Votre panier est vide.</p>
          <Link to="/catalogue">Parcourir le catalogue</Link>
        </div>
      )}
      {status === 'success' && lines.length > 0 && (
        <div className="cart-page__layout">
          <ul className="cart-page__lines">
            {lines.map((line) => (
              <CartLine
                key={line.productId}
                product={line.product}
                laboratory={line.laboratory}
                quantity={line.quantity}
                busy={busy}
                onQuantityChange={setQuantity}
                onRemove={removeItem}
              />
            ))}
          </ul>
          <CartSummary
            totals={totals}
            itemCount={itemCount}
            busy={busy}
            stockIssues={findStockIssues(lines)}
            onAdjustStock={adjustStock}
            onClear={clear}
          />
        </div>
      )}
    </div>
  );
}
