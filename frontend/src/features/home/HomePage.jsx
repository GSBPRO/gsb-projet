import { useEffect, useState } from 'react';
import PageLoader from '../loader/PageLoader.jsx';
import useAuth from '../auth/useAuth.js';
import useReadyWithTimeout from '../loader/useReadyWithTimeout.js';
import HomeHero from './HomeHero.jsx';
import HomeVideoBand from './HomeVideoBand.jsx';

// La navigation doit rester disponible même si la 3D met du temps à démarrer.
const MAX_LOADING_MS = 1500;
const FIRST_VISIT_MIN_MS = 350;

// Gardé en dehors du composant : vrai dès que l'écran de chargement a été montré une fois.
// Les visites suivantes de l'accueil n'imposent plus d'attente.
let hasShownLoader = false;

// Accueil du professionnel de santé : un écran de chargement, le temps que la molécule 3D soit prête.
export default function HomePage() {
  const { user } = useAuth();
  // Fonction passée à useState : la durée est choisie une seule fois, au premier affichage.
  const [minLoadingMs] = useState(() => (hasShownLoader ? 0 : FIRST_VISIT_MIN_MS));
  const [isReady, markReady] = useReadyWithTimeout(MAX_LOADING_MS, minLoadingMs);

  useEffect(() => {
    hasShownLoader = true;
  }, []);

  return (
    <>
      {/* Première arrivée : on sait que le chargement dure, le loader s'affiche donc tout de suite. */}
      <PageLoader isVisible={!isReady} showImmediately={minLoadingMs > 0} />
      <HomeVideoBand />
      <HomeHero userName={`${user.firstName} ${user.lastName}`} onMoleculeReady={markReady} isRevealed={isReady} />
    </>
  );
}
