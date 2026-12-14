// Vérifications côté navigateur pour aider l'utilisateur.
// Le serveur vérifie également chaque valeur (NF03).
// Regex : du texte sans espace ni @, puis un @, puis du texte, un point et du texte (ex. nom@site.fr).
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export const PASSWORD_MIN = 12;

// Les scripts de démonstration et le serveur appliquent les mêmes règles.
// Renvoie le message d'erreur, ou '' si le mot de passe convient.
export function passwordError(value) {
  if (value.length < PASSWORD_MIN) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`;
  }
  if (new TextEncoder().encode(value).length > 72) {
    return 'Le mot de passe est trop long (72 octets maximum).';
  }
  // Une regex par type de caractère : [a-z] minuscule, [A-Z] majuscule, \d chiffre, [^A-Za-z0-9] tout le reste (spécial).
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    return 'Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial.';
  }
  return '';
}

// Téléphone facultatif : chiffres, espaces, points, tirets, + et parenthèses (6 à 20 caractères).
export function isValidPhone(value) {
  return value.trim() === '' || /^[\d .+()-]{6,20}$/.test(value.trim());
}
