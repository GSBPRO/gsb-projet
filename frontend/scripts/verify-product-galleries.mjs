import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Le jeu de données SQL est la source des galeries de départ. Le contrôle fonctionne hors connexion.
const seed = readFileSync(new URL('../../database/seed.sql', import.meta.url), 'utf8');
const start = seed.indexOf('INSERT INTO IMAGE_PRODUIT');
assert.ok(start >= 0, 'Images absentes du jeu de données.');
const galleries = new Map();
let files = 0;
let visuals = 0;
for (const row of seed.slice(start).split(/\r?\n/)) {
  if (!row.trim().startsWith('(')) continue;
  const match = row.match(/^\s*\((\d+), '([^']+)', (?:NULL|'([^']+)'), '(.+)', (\d+)\)[,;]$/);
  assert.ok(match, 'Ligne IMAGE_PRODUIT incorrecte : ' + row);
  const [, id, src, thumb, label, order] = match;
  const positions = galleries.get(id) ?? new Set();
  assert.ok(label.trim(), src);
  assert.ok(!positions.has(order), 'Position répétée dans la galerie de ' + id);
  positions.add(order);
  galleries.set(id, positions);

  if (Number(id) >= 8) assert.ok(thumb, 'Miniature manquante pour ' + src);
  for (const path of [src, thumb].filter(Boolean)) {
    assert.ok(path.startsWith('/produits/'));
    assert.ok(existsSync(new URL('../public' + path, import.meta.url)), 'Fichier manquant : ' + path);
    files += 1;
  }
}

assert.equal(galleries.size, 40);
for (let id = 1; id <= 40; id += 1) {
  // Quatre ou cinq visuels, numérotés sans trou à partir de 1.
  const positions = [...galleries.get(String(id))].map(Number);
  assert.ok(positions.length >= 4, 'Galerie incomplète ' + id);
  assert.deepEqual(positions, positions.map((_, index) => index + 1), 'Galerie ' + id);
  visuals += positions.length;
}
console.log(`40 galeries, ${visuals} visuels et ${files - visuals} miniatures vérifiés.`);
