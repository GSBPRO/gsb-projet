import { useEffect, useState } from 'react';
import { readProductImage } from './imageUpload.js';
import { validateProduct } from './productManagementService.js';

// Logique du formulaire produit (admin et fournisseur) : valeurs, vérification, image, envoi.
// onSubmit(values) : appelle le service ; l’API peut aussi signaler une erreur par champ.
// options : { requireImage, validateStock } ; initial : les valeurs de départ (modification) ou {}.
export default function useProductForm(initial, onSubmit, options) {
  const [values, setValues] = useState({
    name: initial.name ?? '',
    format: initial.format ?? '',
    description: initial.description ?? '',
    categoryId: initial.categoryId ?? '',
    laboratoryId: initial.laboratoryId ?? '',
    priceHt: initial.priceHt ?? '',
    vatRate: initial.vatRate ?? 20,
    stock: initial.stock ?? 0,
    image: initial.image ?? '',
    file: null,
    revision: initial.revision,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [reading, setReading] = useState(false);

  useEffect(() => {
    const url = values.image;
    if (url.startsWith('blob:')) return () => URL.revokeObjectURL(url);
  }, [values.image]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  async function handleImageChange(event) {
    const file = event.target.files[0];
    if (!file) return;
    setReading(true);
    try {
      const image = await readProductImage(file);
      setValues((previous) => ({ ...previous, image, file }));
      setErrors((previous) => ({ ...previous, image: '' }));
    } catch (error) {
      setErrors((previous) => ({ ...previous, image: error.message }));
    }
    // Permet de rechoisir le même fichier après une erreur.
    event.target.value = '';
    setReading(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting || reading) return;

    const found = validateProduct(values, options);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      if (error.code === 'VALIDATION' && error.details) {
        setErrors(error.details);
      } else {
        setFormError(error.message || 'Le produit n’a pas pu être enregistré. Réessayez dans un instant.');
      }
    }
    setIsSubmitting(false);
  }

  return { values, errors, formError, isSubmitting, reading, handleChange, handleImageChange, handleSubmit };
}
