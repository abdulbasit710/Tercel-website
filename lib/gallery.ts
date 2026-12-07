import 'server-only';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  uploadedAt: string;
};

const directory = process.env.GALLERY_STORAGE_DIR || path.join(process.cwd(), 'data', 'gallery');
const maxBytes = 4 * 1024 * 1024;

export function galleryPasswordMatches(value: string | null) {
  const expected = process.env.GALLERY_ADMIN_PASSWORD;
  if (!expected || !value) return false;
  const actualHash = Buffer.from(value);
  const expectedHash = Buffer.from(expected);
  return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash);
}

export const galleryPasswordConfigured = () => Boolean(process.env.GALLERY_ADMIN_PASSWORD);

async function listLocalGalleryPhotos(): Promise<GalleryPhoto[]> {
  try {
    const names = (await readdir(/*turbopackIgnore: true*/ directory)).filter(name => /^[0-9a-f-]{36}\.json$/.test(name));
    const photos = await Promise.all(names.map(async name => {
      try { return JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ directory, name), 'utf8')) as GalleryPhoto; }
      catch { return null; }
    }));
    return photos.filter((photo): photo is GalleryPhoto => photo !== null)
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

function imageType(buffer: Buffer) {
  if (buffer.length >= 3 && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { extension: 'jpg', mime: 'image/jpeg' };
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { extension: 'png', mime: 'image/png' };
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return { extension: 'webp', mime: 'image/webp' };
  return null;
}

async function validatedImage(file: File) {
  if (file.size === 0 || file.size > maxBytes) throw new Error('Choose a JPG, PNG or WebP image under 4 MB.');
  const buffer = Buffer.from(await file.arrayBuffer());
  const type = imageType(buffer);
  if (!type) throw new Error('Choose a JPG, PNG or WebP image.');
  return { buffer, type };
}

function metadataPath(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return path.join(/*turbopackIgnore: true*/ directory, `${id}.json`);
}

async function findGalleryPhoto(id: string): Promise<GalleryPhoto | null> {
  const file = metadataPath(id);
  if (!file) return null;
  try { return JSON.parse(await readFile(/*turbopackIgnore: true*/ file, 'utf8')) as GalleryPhoto; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function imageName(photo: GalleryPhoto) {
  const name = photo.src.split('/').pop();
  return name && /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name) ? name : null;
}

async function saveLocalGalleryPhoto(file: File, caption: string): Promise<GalleryPhoto> {
  const { buffer, type } = await validatedImage(file);
  const id = randomUUID();
  const name = `${id}.${type.extension}`;
  const cleanCaption = caption.trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120);
  const photo: GalleryPhoto = {
    id,
    src: `/api/gallery/image/${name}`,
    alt: cleanCaption || 'Gallery photograph',
    caption: cleanCaption,
    uploadedAt: new Date().toISOString(),
  };
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ directory, name), buffer, { flag: 'wx' });
  await writeFile(path.join(/*turbopackIgnore: true*/ directory, `${id}.json`), JSON.stringify(photo), { flag: 'wx' });
  return photo;
}

async function updateLocalGalleryPhoto(id: string, caption: string, file: File | null): Promise<GalleryPhoto | null> {
  const current = await findGalleryPhoto(id);
  const target = metadataPath(id);
  if (!current || !target) return null;
  const cleanCaption = caption.trim().slice(0, 120);
  if (!cleanCaption) throw new Error('Enter a caption.');
  const image = file ? await validatedImage(file) : null;
  const nextName = image ? `${randomUUID()}.${image.type.extension}` : null;
  const updated: GalleryPhoto = { ...current, caption: cleanCaption, alt: cleanCaption, src: nextName ? `/api/gallery/image/${nextName}` : current.src };
  const temporary = path.join(/*turbopackIgnore: true*/ directory, `${randomUUID()}.tmp`);
  try {
    if (image && nextName) await writeFile(path.join(/*turbopackIgnore: true*/ directory, nextName), image.buffer, { flag: 'wx' });
    await writeFile(temporary, JSON.stringify(updated), { flag: 'wx' });
    await rename(temporary, target);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    if (nextName) await unlink(path.join(/*turbopackIgnore: true*/ directory, nextName)).catch(() => {});
    throw error;
  }
  const oldName = imageName(current);
  if (nextName && oldName) await unlink(path.join(/*turbopackIgnore: true*/ directory, oldName)).catch(() => {});
  return updated;
}

async function deleteLocalGalleryPhoto(id: string): Promise<boolean> {
  const current = await findGalleryPhoto(id);
  const target = metadataPath(id);
  if (!current || !target) return false;
  await unlink(target);
  const name = imageName(current);
  if (name) await unlink(path.join(/*turbopackIgnore: true*/ directory, name)).catch(() => {});
  return true;
}

export async function readGalleryImage(name: string) {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return null;
  if (firebaseEnabled()) {
    try {
      const [buffer] = await firebaseServices().bucket.file(`gallery/images/${name}`).download();
      const type = imageType(buffer);
      return type && name.endsWith(`.${type.extension}`) ? { buffer, mime: type.mime } : null;
    } catch (error) {
      if (Number((error as { code?: number }).code) === 404) return null;
      throw error;
    }
  }
  try {
    const buffer = await readFile(path.join(/*turbopackIgnore: true*/ directory, name));
    const type = imageType(buffer);
    if (!type || !name.endsWith(`.${type.extension}`)) return null;
    return { buffer, mime: type.mime };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

const firebaseEnabled = () => Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON && process.env.FIREBASE_STORAGE_BUCKET);
export const galleryStorageReady = () => firebaseEnabled() || !process.env.VERCEL;

function firebaseServices() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
  if (!serviceAccountJson || !bucketName) throw new Error('Firebase gallery storage is not configured.');
  const app = getApps().find(item => item.name === 'tercel-gallery') || initializeApp({
    credential: cert(JSON.parse(serviceAccountJson)),
    storageBucket: bucketName,
  }, 'tercel-gallery');
  return { db: getFirestore(app), bucket: getStorage(app).bucket(bucketName) };
}

function storageName(photo: GalleryPhoto) {
  const name = imageName(photo);
  return name ? `gallery/images/${name}` : null;
}

async function saveFirebaseImage(file: File) {
  const { buffer, type } = await validatedImage(file);
  const name = `${randomUUID()}.${type.extension}`;
  await firebaseServices().bucket.file(`gallery/images/${name}`).save(buffer, {
    resumable: false,
    contentType: type.mime,
    metadata: { cacheControl: 'public, max-age=31536000, immutable' },
  });
  return name;
}

export async function listGalleryPhotos(): Promise<GalleryPhoto[]> {
  if (!galleryStorageReady()) return [];
  if (!firebaseEnabled()) return listLocalGalleryPhotos();
  const snapshot = await firebaseServices().db.collection('galleryPhotos').orderBy('uploadedAt', 'desc').get();
  return snapshot.docs.map(doc => doc.data() as GalleryPhoto);
}

export async function saveGalleryPhoto(file: File, caption: string): Promise<GalleryPhoto> {
  if (!galleryStorageReady()) throw new Error('Firebase gallery storage is not configured.');
  if (!firebaseEnabled()) return saveLocalGalleryPhoto(file, caption);
  const name = await saveFirebaseImage(file);
  const cleanCaption = caption.trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120);
  const photo: GalleryPhoto = {
    id: randomUUID(), src: `/api/gallery/image/${name}`, alt: cleanCaption || 'Gallery photograph',
    caption: cleanCaption, uploadedAt: new Date().toISOString(),
  };
  try { await firebaseServices().db.collection('galleryPhotos').doc(photo.id).create(photo); }
  catch (error) { await firebaseServices().bucket.file(`gallery/images/${name}`).delete({ ignoreNotFound: true }).catch(() => {}); throw error; }
  return photo;
}

export async function updateGalleryPhoto(id: string, caption: string, file: File | null): Promise<GalleryPhoto | null> {
  if (!galleryStorageReady()) throw new Error('Firebase gallery storage is not configured.');
  if (!firebaseEnabled()) return updateLocalGalleryPhoto(id, caption, file);
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { db, bucket } = firebaseServices();
  const ref = db.collection('galleryPhotos').doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return null;
  const current = snapshot.data() as GalleryPhoto;
  const cleanCaption = caption.trim().slice(0, 120);
  if (!cleanCaption) throw new Error('Enter a caption.');
  const nextName = file ? await saveFirebaseImage(file) : null;
  const updated: GalleryPhoto = { ...current, caption: cleanCaption, alt: cleanCaption, src: nextName ? `/api/gallery/image/${nextName}` : current.src };
  try { await ref.set(updated); }
  catch (error) { if (nextName) await bucket.file(`gallery/images/${nextName}`).delete({ ignoreNotFound: true }).catch(() => {}); throw error; }
  const oldName = storageName(current);
  if (nextName && oldName) await bucket.file(oldName).delete({ ignoreNotFound: true }).catch(() => {});
  return updated;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  if (!galleryStorageReady()) throw new Error('Firebase gallery storage is not configured.');
  if (!firebaseEnabled()) return deleteLocalGalleryPhoto(id);
  if (!/^[0-9a-f-]{36}$/.test(id)) return false;
  const { db, bucket } = firebaseServices();
  const ref = db.collection('galleryPhotos').doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  const name = storageName(snapshot.data() as GalleryPhoto);
  await ref.delete();
  if (name) await bucket.file(name).delete({ ignoreNotFound: true }).catch(() => {});
  return true;
}
