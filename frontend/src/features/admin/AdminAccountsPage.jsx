import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import ButtonLink from '../../components/ui/ButtonLink.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Input from '../../components/ui/Input.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import PageState from '../../components/ui/PageState.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import useLoader from '../../utils/useLoader.js';
import { ROLES } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import { deleteUser, listUsers, setUserActive } from './adminUserService.js';
import UserForm from './UserForm.jsx';
import './AdminPages.css';

// Gestion des comptes (F01, F21) : création, modification, activation et désactivation.
// Il n'y a pas d'inscription sur le site : seul l'administrateur crée des comptes (F02).
export default function AdminAccountsPage() {
  // « user: currentAdmin » : on renomme pour ne pas confondre l'admin connecté avec les comptes de la liste.
  const { user: currentAdmin, refreshAccount } = useAuth();
  // useLoader charge les comptes et donne l'état (chargement, erreur, succès), les données et reload pour recharger.
  const { status, data, reload } = useLoader(listUsers);
  // editing : null (rien), 'new' (création) ou le compte en cours de modification.
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');

  async function changeStatus(user, remove = false) {
    if (busy) return;
    const name = `${user.firstName} ${user.lastName}`;
    if (remove && !window.confirm(`Supprimer définitivement le compte de ${name} ?`)) return;
    if (!remove && user.active && !window.confirm(`Désactiver le compte de ${name} et fermer ses sessions ?`)) return;
    setMessage('');
    setBusy(true);
    try {
      if (remove) await deleteUser(user.id);
      else await setUserActive(user.id, !user.active);
      await reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaved(account) {
    refreshAccount(account);
    setEditing(null);
    setMessage('');
    await reload();
  }

  const filteredUsers = data?.users.filter((user) =>
    `${user.firstName} ${user.lastName} ${user.email} ${user.role}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const laboratoryName = (id) => data.laboratories.find((laboratory) => laboratory.id === id)?.name;

  return (
    <div>
      <PageHeader title="Comptes" subtitle="Les professionnels, fournisseurs et administrateurs.">
        <ButtonLink to="/admin/laboratoires" variant="secondary">Gérer les laboratoires</ButtonLink>
        {!editing && <Button disabled={busy || !data} onClick={() => setEditing('new')}>Créer un compte</Button>}
      </PageHeader>

      {editing && data && (
        <UserForm
          key={editing === 'new' ? 'new' : editing.id} // une clé différente par compte : le formulaire repart de zéro quand on en change
          user={editing === 'new' ? null : editing}
          isSelf={editing.id === currentAdmin.id}
          laboratories={data.laboratories}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {message && (
        <p className="admin-error" role="alert">
          {message}
        </p>
      )}

      <div className="admin-filters">
        <Input label="Rechercher un compte" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <PageState status={status} isEmpty={filteredUsers?.length === 0} emptyText="Aucun compte." onRetry={reload}>
        {data && (
          <DataTable caption="Comptes utilisateurs">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Email</th>
                <th scope="col">Profil</th>
                <th scope="col">Statut</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>
                      {user.firstName} {user.lastName}
                    </strong>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    {user.role}
                    {user.role === ROLES.supplier && <span className="muted"> · {laboratoryName(user.supplierId)}</span>}
                  </td>
                  <td>
                    <StatusBadge tone={user.active ? 'success' : 'neutral'}>{user.active ? 'Actif' : 'Désactivé'}</StatusBadge>{' '}
                    {user.mustChangePassword && <StatusBadge tone="pending">Mot de passe provisoire</StatusBadge>}
                  </td>
                  <td>
                    <div className="data-table__actions">
                      <Button variant="secondary" className="btn--small" disabled={busy || Boolean(editing)} onClick={() => setEditing(user)}>
                        Modifier<span className="visually-hidden"> {user.firstName} {user.lastName}</span>
                      </Button>
                      {/* Pas de bouton sur son propre compte : un admin ne peut pas se désactiver lui-même. */}
                      {user.id !== currentAdmin.id && (
                        <>
                          <Button variant="secondary" className="btn--small" disabled={busy || Boolean(editing)} onClick={() => changeStatus(user)}>
                            {user.active ? 'Désactiver' : 'Activer'}
                            <span className="visually-hidden"> {user.firstName} {user.lastName}</span>
                          </Button>
                          <Button variant="danger" className="btn--small" disabled={busy || Boolean(editing)} onClick={() => changeStatus(user, true)}>
                            Supprimer<span className="visually-hidden"> {user.firstName} {user.lastName}</span>
                          </Button>
                        </>
                      )}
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
