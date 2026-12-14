import { Link } from 'react-router-dom';
import QuantityStepper from '../../components/ui/QuantityStepper.jsx';
import { formatPrice } from '../../utils/price.js';
import ProductImage from '../catalogue/ProductImage.jsx';
import StockBadge from '../catalogue/StockBadge.jsx';
import { MAX_QUANTITY } from './cartService.js';
import './CartLine.css';

// Une ligne du panier : le produit, son prix unitaire, la quantité modifiable et le total de la ligne.
export default function CartLine({ product, laboratory, quantity, busy, onQuantityChange, onRemove }) {
  const ttc = product.priceTtc * quantity;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY, product.stock));

  return (
    <li className="cart-line">
      {product.unavailable ? (
        <div className="cart-line__image" />
      ) : (
        <Link to={`/catalogue/${product.id}`} className="cart-line__image" aria-label={`Voir la fiche de ${product.name}`}>
          <ProductImage product={product} laboratoryColor={laboratory?.color} />
        </Link>
      )}

      <div className="cart-line__info">
        {product.unavailable ? (
          <strong>{product.name}</strong>
        ) : (
          <>
            <Link to={`/catalogue/${product.id}`} className="cart-line__name">
              {product.name}
            </Link>
            <p className="cart-line__format">{[product.format, laboratory?.name].filter(Boolean).join(' · ')}</p>
            <p className="cart-line__unit">
              {formatPrice(product.priceHt)} HT · {formatPrice(product.priceTtc)} TTC l’unité
            </p>
            <StockBadge stock={product.stock} />
          </>
        )}
        {quantity > product.stock && (
          <p className="cart-line__issue">
            {product.stock === 0
              ? 'Retirez cet article du panier pour continuer.'
              : `Seulement ${product.stock} disponible${product.stock > 1 ? 's' : ''} : réduisez la quantité.`}
          </p>
        )}
      </div>

      <div className="cart-line__controls">
        <QuantityStepper
          value={quantity}
          max={maxQuantity}
          disabled={busy || !product.stock}
          onChange={(value) => onQuantityChange(product.id, Math.min(value, maxQuantity))}
          label={`Quantité de ${product.name}`}
        />
        {!product.unavailable && <p className="cart-line__total">{formatPrice(ttc)} TTC</p>}
        <button type="button" className="cart-line__remove" disabled={busy} onClick={() => onRemove(product.id)}>
          Supprimer<span className="visually-hidden"> {product.name} du panier</span>
        </button>
      </div>
    </li>
  );
}
