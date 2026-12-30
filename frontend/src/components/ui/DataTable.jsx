import './DataTable.css';

// Tableau de liste. « caption » décrit le tableau aux lecteurs d'écran (il reste invisible à l'écran).
// tabIndex : sur téléphone, le tableau défile sur le côté ; il doit aussi pouvoir défiler au clavier.
export default function DataTable({ caption, children }) {
  return (
    <div className="data-table" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption className="visually-hidden">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
