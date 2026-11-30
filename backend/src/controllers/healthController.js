// Sert à vérifier que l'API répond. La connexion à MySQL y sera ajoutée à l'étape 2.3.
export function getHealth(req, res) {
  res.json({ status: 'ok' });
}
