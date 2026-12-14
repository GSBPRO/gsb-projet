import assert from 'node:assert/strict';
import test from 'node:test';
import { filterParams, filterProducts, readFilters } from '../src/features/catalogue/catalogueFilters.js';
import { buildCatalogueMenuCards } from '../src/features/catalogue/catalogueMenuCards.js';

const laboratories = [{ id: 1, name: 'Érable' }, { id: 2, name: 'Aster' }];
const products = [
  { id: 1, name: 'Gel', categoryId: 2, laboratoryId: 1, stock: 3, priceHt: 10, priceTtc: 12 },
  { id: 2, name: 'Crème', categoryId: 2, laboratoryId: 1, stock: 0, priceHt: 11, priceTtc: 11.61 },
  { id: 3, name: 'Crème', categoryId: 1, laboratoryId: 2, stock: 2, priceHt: 5, priceTtc: 6 },
];

function visibleIds(query) {
  const filters = readFilters(new URLSearchParams(query));
  return filterProducts(products, laboratories, filters).map(product => product.id);
}

test('des taux de TVA différents inversent le classement HT des deux premiers produits', () => {
  assert.deepEqual(visibleIds('tri=price-asc'), [3, 2, 1]);
  assert.deepEqual(visibleIds('tri=price-desc'), [1, 2, 3]);
  assert.deepEqual(visibleIds('tri=name'), [2, 3, 1]);
  assert.deepEqual(visibleIds(''), [1, 2, 3]);
});

test('les adresses du menu appliquent la catégorie ou la disponibilité indiquée', () => {
  const cards = buildCatalogueMenuCards({ products, categories: [{ id: 2, name: 'Soins' }] });
  for (const card of cards) {
    const url = new URL(card.to, 'https://example.org');
    const ids = visibleIds(url.search);
    assert.deepEqual(ids, card.key === 'en-stock' ? [1, 3] : [1, 2]);
    assert.equal(ids.length, card.count);
  }
});

test('l’adresse restitue la recherche et les quatre critères après navigation', () => {
  const filters = { search: 'Éra  GEL', categoryId: 2, laboratoryId: 1, inStockOnly: true, sort: 'price-asc' };
  const query = filterParams(filters).toString();
  assert.deepEqual(readFilters(new URLSearchParams(query)), filters);
  assert.deepEqual(visibleIds(query), [1]);
  assert.deepEqual(visibleIds('q=creme&laboratoire=2'), [3]);
  assert.deepEqual(visibleIds('q=creme&categorie=2&stock=1'), []);
});

test('effacer les critères restaure la liste complète et les valeurs invalides sont ignorées', () => {
  const defaults = readFilters(new URLSearchParams());
  assert.equal(filterParams(defaults).toString(), '');
  assert.deepEqual(readFilters(new URLSearchParams('categorie=-1&laboratoire=abc&stock=non&tri=inconnu')), defaults);
  assert.deepEqual(visibleIds('q=inexistant'), []);
  assert.deepEqual(visibleIds(''), [1, 2, 3]);
});
