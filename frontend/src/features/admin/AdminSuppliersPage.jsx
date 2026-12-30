import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import ButtonLink from '../../components/ui/ButtonLink.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import PageState from '../../components/ui/PageState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import useLoader from '../../utils/useLoader.js';
import { deleteSupplier, listSuppliers, setSupplierActive } from './adminSupplierService.js';
import SupplierForm from './SupplierForm.jsx';
import './AdminPages.css';

// Gestion des laboratoires partenaires : ajout, modification, activation et suppression.
// Désactiver un laboratoire retire ses produits du catalogue, sans rien supprimer.
export default function AdminSuppliersPage() {
  const { status, data: suppliers, reload } = useLoader(listSuppliers);
  // editing : null (rien), 'new' (création) ou le laboratoire en cours de modification.
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action, question) {
    if (busy || (question && !window.confirm(question))) return;
    setMessage('');
    setBusy(true);
    try {
      await action();
      await reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaved() {
    setEditing(null);
    setMessage('');
    await reload();
  }

  const locked = busy || Boolean(editing);

  return (
    <div>
      <PageHeader title="Laboratoires" subtitle="Les fournisseurs partenaires et leurs coordonnées.">
        <ButtonLink to="/admin/comptes" variant="secondary">Retour aux comptes</ButtonLink>
        {!editing && <Button disabled={busy} onClick={() => setEditing('new')}>Ajouter un laboratoire</Button>}
      </PageHeader>

      {editing && (
        <SupplierForm
          key={editing === 'new' ? 'new' : editing.id}
          supplier={editing === 'new' ? null : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {message && (
        <p className="admin-error" role="alert">
          {message}
        </p>
      )}

      <PageState status={status} isEmpty={suppliers?.length === 0} emptyText="Aucun laboratoire." onRetry={reload}>
        {suppliers && (
          <DataTable caption="Laboratoires partenaires">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Contact</th>
                <th scope="col">Statut</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td>
                    <strong>{supplier.name}</strong>
                    {supplier.address && <div className="muted">{supplier.address}</div>}
                  </td>
                  <td>
                    {supplier.email}
                    {supplier.phone && <div className="muted">{supplier.phone}</div>}
                  </td>
                  <td>
                    <StatusBadge tone={supplier.active ? 'success' : 'neutral'}>{supplier.active ? 'Actif' : 'Désactivé'}</StatusBadge>
                  </td>
                  <td>
                    <div className="data-table__actions">
                      <Button variant="secondary" className="btn--small" disabled={locked} onClick={() => setEditing(supplier)}>
                        Modifier<span className="visually-hidden"> {supplier.name}</span>
                      </Button>
                      <Button
                        variant="secondary"
                        className="btn--small"
                        disabled={locked}
                        onClick={() => run(
                          () => setSupplierActive(supplier.id, !supplier.active),
                          supplier.active && `Désactiver ${supplier.name} et retirer ses produits du catalogue ?`,
                        )}
                      >
                        {supplier.active ? 'Désactiver' : 'Activer'}
                        <span className="visually-hidden"> {supplier.name}</span>
                      </Button>
                      <Button
                        variant="danger"
                        className="btn--small"
                        disabled={locked}
                        onClick={() => run(() => deleteSupplier(supplier.id), `Supprimer définitivement ${supplier.name} ?`)}
                      >
                        Supprimer<span className="visually-hidden"> {supplier.name}</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </PageState>
    </div>
  );
}
