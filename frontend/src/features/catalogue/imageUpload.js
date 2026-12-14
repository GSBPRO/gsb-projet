const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 3 * 1024 * 1024;

// Aperçu local. Le serveur lit le vrai format, redimensionne et réencode l'image lors de l'envoi.
export async function readProductImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Choisissez une image JPEG, PNG ou WebP.');
  if (file.size > IMAGE_MAX_BYTES) throw new Error('Image trop lourde, 3 Mo maximum.');
  const url = URL.createObjectURL(file);
  try {
    const preview = new Image();
    preview.src = url;
    await preview.decode();
    if (preview.naturalWidth * preview.naturalHeight > 20000000) {
      throw new Error('Choisissez une photo de 20 mégapixels maximum.');
    }
    return url;
  } catch (error) {
    URL.revokeObjectURL(url);
    if (error instanceof DOMException) throw new Error('Cette image est illisible.');
    throw error;
  }
}
