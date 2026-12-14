// L'écran de connexion et les deux autres rôles évitent le téléchargement de Three.js.
export default function loadGlassMolecule() {
  return import('./GlassMolecule.jsx');
}
