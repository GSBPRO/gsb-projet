import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Input from '../../components/ui/Input.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import PageState from '../../components/ui/PageState.jsx';
import useLoader from '../../utils/useLoader.js';
import { formatDateTime } from '../../utils/date.js';
import { formatPrice } from '../../utils/price.js';
import OrderStatusBadge from '../orders/OrderStatusBadge.jsx';
import { DELIVERY_STEPS, listAllOrders, updateOrder } from '../orders/orderService.js';
import { ORDER_STATUSES } from '../orders/orderStatus.js';
import './AdminPages.css';
import '../orders/OrdersTable.css';

// Toutes les commandes de tous les comptes, avec filtre (F24) et mise à jour du statut et de la livraison (F25, F36).
export default function AdminOrdersPage() {
  const { status, data, reload } = useLoader(listAllOrders);
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ text: '', status: '' });

  async function onSaved(reference) {
    await reload();
    setNotice(`Commande ${reference} mise à jour.`);
  }

  function handleFilter(event) {
    setFilters((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  // Filtre (F24) : on garde les commandes qui contiennent le texte tapé ET qui ont le statut choisi.
  // « data?. » : data est vide tant que le chargement n'est pas fini.
  const visible = data?.filter((order) => {
    const text = filters.text.trim().toLowerCase();
    const matchesText = !text || order.reference.toLowerCase().includes(text) || order.customer.toLowerCase().includes(text);
    return matchesText && (!filters.status || order.status === filters.status);
  });

  return (
    <div className="orders-table">
      <PageHeader title="Commandes" subtitle="Toutes les commandes des professionnels de santé." />

      <div className="admin-filters">
        <Input label="Rechercher (référence ou client)" name="text" value={filters.text} onChange={handleFilter} />
        <div className="field">
          <label htmlFor="orders-status-filter" className="field__label">
            Statut
          </label>
          <select id="orders-status-filter" name="status" className="field__input" value={filters.status} onChange={handleFilter}>
            <option value="">Tous</option>
            {Object.keys(ORDER_STATUSES).map((orderStatus) => (
              <option key={orderStatus} value={orderStatus}>
                {orderStatus}
              </option>
            ))}
          </select>
        </div>
      </div>

      {notice && <p className="admin-success" role="status">{notice}</p>}
      <PageState status={status} isEmpty={status === 'success' && visible.length === 0} emptyText="Aucune commande ne correspond." onRetry={reload}>
        {data && (
          <DataTable caption="Commandes de tous les comptes">
            <thead>
              <tr>
                <th scope="col">Référence</th>
                <th scope="col">Client</th>
                <th scope="col">Date</th>
                <th scope="col" className="is-number">
                  Total TTC
                </th>
                <th scope="col">Statut et livraison</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((order) => (
                <OrderRow key={`${order.id}-${order.status}-${order.deliveryStep}`} order={order} onSaved={onSaved} />
              ))}
            </tbody>
          </DataTable>
        )}
      </PageState>
    </div>
  );
}

// Une ligne : le statut et l'étape de livraison se modifient sur place, puis « Enregistrer ».
function OrderRow({ order, onSaved }) {
  const [form, setForm] = useState({ status: order.status, deliveryStep: order.deliveryStep ?? DELIVERY_STEPS[0] });
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const isLocked = order.status === 'Annulée' || order.deliveryStep === 'Livrée';
  const canCancel = !isLocked && order.deliveryStep !== 'Expédiée';
  const stepIndex = DELIVERY_STEPS.indexOf(order.deliveryStep);
  const changed = form.status !== order.status || (form.status === 'Validée' && form.deliveryStep !== order.deliveryStep);

  async function handleSave() {
    setIsSaving(true);
    setMessage('');
    try {
      await updateOrder(order.id, form);
      await onSaved(order.reference);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <tr>
      <td>
        <strong>{order.reference}</strong>
        <details className="admin-lines">
          <summary>Détail et historique</summary>
          <ul>
            {order.lines.map((line) => (
              <li key={line.productId}>
                {line.quantity} × {line.name} à {formatPrice(line.priceHt)} HT · TVA {line.vatRate} % · {formatPrice(line.quantity * line.priceTtc)} TTC
              </li>
            ))}
          </ul>
          <p>{formatPrice(order.totals.ht)} HT · TVA {formatPrice(order.totals.vat)}</p>
          <p>Livraison · {order.deliveryAddress}</p>
          {order.trackingNumber && <p>Suivi fictif · {order.trackingNumber}</p>}
          {order.paymentStatus && <p>Paiement simulé · {order.paymentStatus}</p>}
          <ul>
            {order.history.map((event, index) => (
              <li key={index}>
                {formatDateTime(event.date)} · {event.status} · {event.comment}
              </li>
            ))}
          </ul>
        </details>
      </td>
      <td data-label="Client">{order.customer}</td>
      <td data-label="Date">{formatDateTime(order.date)}</td>
      <td data-label="Total TTC" className="is-number">{formatPrice(order.totals.ttc)}</td>
      <td>
        <div className="admin-inline">
          <OrderStatusBadge status={order.status} />
          <select
            aria-label={`Statut de la commande ${order.reference}`}
            value={form.status}
            disabled={isLocked || isSaving}
            // On copie le formulaire (...form) et on remplace seulement le statut.
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            {Object.keys(ORDER_STATUSES).map((orderStatus) => (
              <option
                key={orderStatus}
                disabled={(orderStatus === 'En attente' && order.status !== 'En attente')
                  || (orderStatus === 'Annulée' && !canCancel)}
              >
                {orderStatus}
              </option>
            ))}
          </select>
          {/* L'étape de livraison n'a de sens que pour une commande validée. */}
          {form.status === 'Validée' && (
            <select
              aria-label={`Livraison de la commande ${order.reference}`}
              value={form.deliveryStep}
              disabled={isLocked || isSaving}
              onChange={(event) => setForm({ ...form, deliveryStep: event.target.value })}
            >
              {DELIVERY_STEPS.map((step, index) => (
                <option key={step} disabled={index < stepIndex || index > stepIndex + 1}>{step}</option>
              ))}
            </select>
          )}
          <Button variant="secondary" className="btn--small" disabled={isSaving || isLocked || !changed} onClick={handleSave}>
            Enregistrer
          </Button>
        </div>
        {message && (
          <p className="admin-error" role="alert">
            {message}
          </p>
        )}
      </td>
    </tr>
  );
}
