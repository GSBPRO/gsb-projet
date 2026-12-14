import { api } from '../../utils/api.js';

// Conserver la charte du menu et des images d'attente, y compris pour de nouvelles catégories.
const categoryColors = ['#5fb0de', '#31516b', '#9fc9dd'];
const laboratoryColors = ['#5fb0de', '#7c8fd4', '#d9a066'];

function withBackdrop(product) {
  const ambiance = product.image === '/produits/p01-paracetamol-500-mg/principal.webp'
    ? '/produits/p01-paracetamol-500-mg/ambiance.webp'
    : null;
  return { ...product, ambiance, blurredAmbiance: Boolean(product.image && !ambiance) };
}

export async function getCatalogue() {
  const { products, categories, laboratories } = await api('/catalogue');
  return {
    products: products.map(withBackdrop),
    categories: categories.map(item => ({ ...item, color: categoryColors[(item.id - 1) % categoryColors.length] })),
    laboratories: laboratories.map(item => ({ ...item, color: laboratoryColors[(item.id - 1) % laboratoryColors.length] })),
  };
}

export async function getProduct(productId) {
  if (!/^[1-9][0-9]*$/.test(productId)) return null;
  try {
    const product = await api(`/catalogue/${productId}`);
    return withBackdrop(product);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}
