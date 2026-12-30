import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import { saveSupplier, validateSupplier } from './adminSupplierService.js';
import './AdminPages.css';

// Formulaire de création (supplier = null) ou de modification d'un laboratoire partenaire.
export default function SupplierForm({ supplier, onSaved, onCancel }) {
  const [values, setValues] = useState({
    name: supplier?.name ?? '',
    email: supplier?.email ?? '',
    phone: supplier?.phone ?? '',
    address: supplier?.address ?? '',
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

    const found = validateSupplier(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      await saveSupplier(supplier?.id, values);
      await onSaved();
    } catch (error) {
      setFormError(error.message);
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-card" aria-labelledby="supplier-form-title">
      <h2 id="supplier-form-title">{supplier ? `Modifier ${supplier.name}` : 'Ajouter un laboratoire'}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <Input label="Nom du laboratoire" name="name" required maxLength={150} value={values.name} onChange={handleChange} error={errors.name} />
        <Input label="Email de contact" type="email" name="email" required maxLength={255} value={values.email} onChange={handleChange} error={errors.email} />
        <Input label="Téléphone" type="tel" name="phone" maxLength={20} value={values.phone} onChange={handleChange} error={errors.phone} />
        <Input label="Adresse" name="address" maxLength={255} value={values.address} onChange={handleChange} error={errors.address} />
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
