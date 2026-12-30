import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import { ROLES } from '../auth/roles.js';
import { createUser, updateUser, validateUser } from './adminUserService.js';
import './AdminPages.css';

// Formulaire de création (user = null) ou de modification d'un compte (F01, F21).
// À la création, l'administrateur donne un mot de passe provisoire : la personne devra le changer (F04).
export default function UserForm({ user, laboratories, isSelf, onSaved, onCancel }) {
  const isNew = !user; // pas de compte reçu = création ; sinon = modification
  // « user?.email ?? '' » : si user est null (création) on prend '', sinon la valeur actuelle du compte.
  const [values, setValues] = useState({
    email: user?.email ?? '',
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    professionalNumber: user?.professionalNumber ?? '',
    role: user?.role ?? ROLES.professional,
    supplierId: user?.supplierId ?? '',
    profession: user?.profession ?? '',
    temporaryPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(event) {
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    const found = validateUser(values, { isNew });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      const saved = await (isNew ? createUser(values) : updateUser(user.id, values));
      await onSaved(saved);
    } catch (error) {
      setFormError(error.message);
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="user-form-title">
      <h2 id="user-form-title">{isNew ? 'Créer un compte' : `Modifier ${user.firstName} ${user.lastName}`}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <Input label="Prénom" name="firstName" required maxLength={100} value={values.firstName} onChange={handleChange} error={errors.firstName} />
        <Input label="Nom" name="lastName" required maxLength={100} value={values.lastName} onChange={handleChange} error={errors.lastName} />
        <Input
          label="Email"
          type="email"
          name="email"
          required
          maxLength={255}
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <SelectField label="Profil" name="role" disabled={isSelf} value={values.role} onChange={handleChange} error={errors.role}>
          {Object.values(ROLES).map((role) => (
            <option key={role}>{role}</option>
          ))}
        </SelectField>
        {/* Ce champ n'apparaît que si le profil choisi est « Fournisseur » (RG01). */}
        {values.role === ROLES.supplier && (
          <SelectField label="Fournisseur" name="supplierId" value={values.supplierId} onChange={handleChange} error={errors.supplierId} placeholder="Choisir…">
            {laboratories.map((laboratory) => (
              <option key={laboratory.id} value={laboratory.id} disabled={!laboratory.active}>
                {laboratory.name}
              </option>
            ))}
          </SelectField>
        )}
        {values.role === ROLES.professional && (
          <>
            <Input label="Profession" name="profession" required maxLength={80} value={values.profession} onChange={handleChange} error={errors.profession} />
            <Input
              label="Numéro RPPS (11 chiffres) ou ADELI (9 chiffres)"
              name="professionalNumber"
              inputMode="numeric"
              maxLength={11}
              required
              value={values.professionalNumber}
              onChange={handleChange}
              error={errors.professionalNumber}
            />
          </>
        )}
        {isNew && (
          <Input
            label="Mot de passe provisoire"
            type="password"
            name="temporaryPassword"
            autoComplete="new-password"
            required
            value={values.temporaryPassword}
            onChange={handleChange}
            error={errors.temporaryPassword}
          />
        )}
        {formError && (
          <p className="admin-error" role="alert">
            {formError}
          </p>
        )}
        <div className="admin-inline">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
          <Button variant="secondary" disabled={isSaving} onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </form>
    </section>
  );
}
