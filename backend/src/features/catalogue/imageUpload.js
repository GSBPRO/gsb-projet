import multer from 'multer';
import sharp from 'sharp';
import { HttpError } from '../../errors/HttpError.js';
import { invalidForm } from './productValidation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 12, fieldSize: 5000, parts: 14 },
}).single('image');

export function parseProduct(req, res, next) {
  upload(req, res, error => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'TOO_LARGE', 'Image trop lourde, 3 Mo maximum.'));
    next(new HttpError(400, 'UPLOAD', 'Formulaire incorrect. Joignez au maximum une image.'));
  });
}

// On vérifie le contenu et on réencode les pixels pour éliminer les métadonnées et les données annexes.
export async function encodePhoto(file) {
  if (!file) return null;
  try {
    const source = sharp(file.buffer, { limitInputPixels: 20000000 });
    const { format, pages } = await source.metadata();
    if (['jpeg', 'png', 'webp'].includes(format) && file.mimetype === 'image/' + format && !(pages > 1)) {
      return await source.rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 }).toBuffer();
    }
  } catch {
    // Une image tronquée ou trop grande peut échouer au décodage, même si sa signature est valide.
  }
  throw invalidForm({ image: 'Image illisible. Choisissez un JPEG, PNG ou WebP fixe de 20 mégapixels maximum.' });
}
