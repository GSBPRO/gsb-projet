import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { filterParams, filterProducts, readFilters } from './catalogueFilters.js';

export default function useCatalogueFilters(products, laboratories) {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const visibleProducts = useMemo(
    () => filterProducts(products, laboratories, filters),
    [products, laboratories, filters],
  );

  function setFilter(name, value) {
    // Le bouton Retour doit retrouver la sélection, sans repasser par chaque lettre tapée.
    setParams(filterParams({ ...filters, [name]: value }), { replace: true });
  }

  function resetFilters() {
    setParams({}, { replace: true });
  }

  const hasActiveFilters = filterParams(filters).size > 0;
  return { filters, setFilter, resetFilters, hasActiveFilters, visibleProducts };
}
