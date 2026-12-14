export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Pertinence' },
  { value: 'price-asc', label: 'Prix TTC croissant' },
  { value: 'price-desc', label: 'Prix TTC décroissant' },
  { value: 'name', label: 'Nom (A à Z)' },
];

function readId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function readFilters(params) {
  const sort = params.get('tri');
  return {
    search: params.get('q') ?? '',
    categoryId: readId(params.get('categorie')),
    laboratoryId: readId(params.get('laboratoire')),
    inStockOnly: params.get('stock') === '1',
    sort: SORT_OPTIONS.some(option => option.value === sort) ? sort : 'relevance',
  };
}

// On omet les valeurs par défaut pour garder les liens courts, comme /catalogue?stock=1.
export function filterParams(filters) {
  const params = new URLSearchParams();
  if (filters.search) params.set('q', filters.search);
  if (filters.categoryId) params.set('categorie', filters.categoryId);
  if (filters.laboratoryId) params.set('laboratoire', filters.laboratoryId);
  if (filters.inStockOnly) params.set('stock', '1');
  if (filters.sort !== 'relevance') params.set('tri', filters.sort);
  return params;
}

// « Éphélide » et « ephelide » doivent donner les mêmes résultats.
function normalize(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function filterProducts(products, laboratories, filters) {
  const labNames = new Map(laboratories.map(lab => [lab.id, lab.name]));
  const words = normalize(filters.search).split(/\s+/).filter(Boolean);

  const filtered = products.filter(product => {
    if (filters.categoryId !== null && product.categoryId !== filters.categoryId) return false;
    if (filters.laboratoryId !== null && product.laboratoryId !== filters.laboratoryId) return false;
    if (filters.inStockOnly && product.stock === 0) return false;
    const searchable = normalize(`${product.name} ${labNames.get(product.laboratoryId) ?? ''}`);
    return words.every(word => searchable.includes(word));
  });

  // filter() a créé un nouveau tableau. Le tri conserve donc l'ordre d'origine du catalogue.
  if (filters.sort === 'price-asc') filtered.sort((a, b) => a.priceTtc - b.priceTtc);
  if (filters.sort === 'price-desc') filtered.sort((a, b) => b.priceTtc - a.priceTtc);
  if (filters.sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return filtered;
}
