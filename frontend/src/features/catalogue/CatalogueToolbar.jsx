import { useEffect, useState } from 'react';
import { SORT_OPTIONS } from './catalogueFilters.js';
import './CatalogueToolbar.css';

// Titre de la liste, nombre de produits, recherche (F10) et tri.
export default function CatalogueToolbar({ resultCount, status, search, sort, onChange }) {
  const plural = resultCount > 1 ? 's' : '';
  // La saisie doit suivre le curseur immédiatement, même si le routeur met à jour l'adresse plus tard.
  const [query, setQuery] = useState(search);
  useEffect(() => setQuery(search), [search]);

  function changeSearch(event) {
    setQuery(event.target.value);
    onChange('search', event.target.value);
  }

  return (
    <div className="catalogue-toolbar">
      <div className="catalogue-toolbar__heading">
        <h2 className="catalogue-toolbar__title">Notre catalogue</h2>
        {/* aria-live : les lecteurs d'écran annoncent le nouveau nombre quand on filtre */}
        <p className="catalogue-toolbar__count" aria-live="polite">
          {status === 'loading' && 'Chargement des produits…'}
          {status === 'success' && `${resultCount} produit${plural} trouvé${plural}`}
        </p>
      </div>

      <label className="catalogue-toolbar__search">
        <span className="catalogue-toolbar__label">Rechercher</span>
        <SearchIcon />
        <input
          type="search"
          value={query}
          onChange={changeSearch}
          placeholder="Un produit, un laboratoire…"
        />
      </label>

      <label className="catalogue-toolbar__sort">
        <span className="catalogue-toolbar__label">Trier par</span>
        <select value={sort} onChange={(event) => onChange('sort', event.target.value)}>
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg className="catalogue-toolbar__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}
