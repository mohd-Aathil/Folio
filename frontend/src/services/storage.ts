import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { createId } from '../utils/ids';

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
}

/** Downscales and re-encodes a photo in the browser before it is uploaded. */
export async function compressImage(
  file: File,
  maxEdge = 1500,
  quality = 0.82,
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) throw new Error('Only image files can be added.');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('That image is larger than 12 MB. Choose a smaller file.');

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot process images.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not prepare the image.'))),
      'image/jpeg',
      quality,
    );
  });

  return { blob, width, height };
}

const NO_BUCKET_CODES = new Set([
  'storage/bucket-not-found',
  'storage/unknown',
  'storage/retry-limit-exceeded',
]);

/** Saves one JPEG and returns its download URL, with a clear error when the project has no bucket. */
async function uploadJpeg(path: string, blob: Blob): Promise<string> {
  const storageRef = ref(storage, path);
  try {
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    return await getDownloadURL(storageRef);
  } catch (error) {
    const code = (error as { code?: string }).code ?? '';
    if (NO_BUCKET_CODES.has(code)) {
      throw new Error(
        'Photos need Cloud Storage, and this Firebase project has no bucket yet. Text and drawing still work.',
      );
    }
    throw error;
  }
}

export async function uploadNotebookImage(notebookId: string, file: File): Promise<string> {
  const { blob } = await compressImage(file);
  return uploadJpeg(`notebooks/${notebookId}/images/${createId()}_.jpg`, blob);
}

export async function uploadAvatar(uid: string, file: File): Promise<string> {
  const { blob } = await compressImage(file, 512, 0.85);
  return uploadJpeg(`users/${uid}/avatar/${createId()}_.jpg`, blob);
}
