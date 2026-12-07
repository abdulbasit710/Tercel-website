import 'server-only';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { del, list, put } from '@vercel/blob';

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

const sessionCookie = 'gallery_session';
const sessionLifetimeSeconds = 12 * 60 * 60;

function sessionSignature(expiresAt: number) {
  return createHmac('sha256', process.env.GALLERY_ADMIN_PASSWORD || '')
    .update(`gallery-session:${expiresAt}`)
    .digest('hex');
}

export function gallerySessionCookie() {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionLifetimeSeconds;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookie}=${expiresAt}.${sessionSignature(expiresAt)}; HttpOnly; SameSite=Strict; Path=/api/gallery; Max-Age=${sessionLifetimeSeconds}${secure}`;
}

export function clearGallerySessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookie}=; HttpOnly; SameSite=Strict; Path=/api/gallery; Max-Age=0${secure}`;
}

export function galleryAuthorized(request: Request) {
  if (galleryPasswordMatches(request.headers.get('x-gallery-password'))) return true;
  const cookie = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1);
  const match = cookie?.match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!match || !galleryPasswordConfigured()) return false;
  const expiresAt = Number(match[1]);
  if (expiresAt <= Math.floor(Date.now() / 1000)) return false;
  const actual = Buffer.from(match[2], 'hex');
  const expected = Buffer.from(sessionSignature(expiresAt), 'hex');
  return timingSafeEqual(actual, expected);
}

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

const blobPrefix = 'tercel-gallery';
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const galleryStorageReady = () => blobEnabled() || !process.env.VERCEL;

type BlobRecord = { photo: GalleryPhoto; metadataUrl: string; updatedAt: string };

async function blobRecords(): Promise<BlobRecord[]> {
  const records: BlobRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `${blobPrefix}/meta/`, cursor, limit: 1000 });
    const entries = await Promise.all(page.blobs.filter(blob => blob.pathname.endsWith('.json')).map(async blob => {
      try {
        const response = await fetch(blob.url, { cache: 'no-store' });
        if (!response.ok) return null;
        const photo = await response.json() as GalleryPhoto;
        if (!/^[0-9a-f-]{36}$/.test(photo.id)) return null;
        return { photo, metadataUrl: blob.url, updatedAt: blob.uploadedAt.toISOString() };
      } catch { return null; }
    }));
    records.push(...entries.filter((entry): entry is BlobRecord => entry !== null));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return records;
}

async function currentBlobRecords() {
  const byId = new Map<string, BlobRecord>();
  for (const record of await blobRecords()) {
    const current = byId.get(record.photo.id);
    if (!current || current.updatedAt < record.updatedAt) byId.set(record.photo.id, record);
  }
  return [...byId.values()];
}

async function putBlobMetadata(photo: GalleryPhoto) {
  return put(`${blobPrefix}/meta/${photo.id}-${randomUUID()}.json`, JSON.stringify(photo), {
    access: 'public', contentType: 'application/json', cacheControlMaxAge: 60,
  });
}

async function putBlobImage(file: File) {
  const { buffer, type } = await validatedImage(file);
  return put(`${blobPrefix}/images/${randomUUID()}.${type.extension}`, new Blob([new Uint8Array(buffer)], { type: type.mime }), {
    access: 'public', contentType: type.mime,
  });
}

export async function listGalleryPhotos(): Promise<GalleryPhoto[]> {
  if (!galleryStorageReady()) return [];
  if (!blobEnabled()) return listLocalGalleryPhotos();
  return (await currentBlobRecords()).map(record => record.photo)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function saveGalleryPhoto(file: File, caption: string): Promise<GalleryPhoto> {
  if (!galleryStorageReady()) throw new Error('Gallery storage is not configured on Vercel.');
  if (!blobEnabled()) return saveLocalGalleryPhoto(file, caption);
  const image = await putBlobImage(file);
  const cleanCaption = caption.trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120);
  const photo: GalleryPhoto = { id: randomUUID(), src: image.url, alt: cleanCaption || 'Gallery photograph', caption: cleanCaption, uploadedAt: new Date().toISOString() };
  try { await putBlobMetadata(photo); }
  catch (error) { await del(image.url).catch(() => {}); throw error; }
  return photo;
}

export async function updateGalleryPhoto(id: string, caption: string, file: File | null): Promise<GalleryPhoto | null> {
  if (!galleryStorageReady()) throw new Error('Gallery storage is not configured on Vercel.');
  if (!blobEnabled()) return updateLocalGalleryPhoto(id, caption, file);
  const record = (await currentBlobRecords()).find(item => item.photo.id === id);
  if (!record) return null;
  const cleanCaption = caption.trim().slice(0, 120);
  if (!cleanCaption) throw new Error('Enter a caption.');
  const image = file ? await putBlobImage(file) : null;
  const photo: GalleryPhoto = { ...record.photo, caption: cleanCaption, alt: cleanCaption, src: image?.url || record.photo.src };
  try { await putBlobMetadata(photo); }
  catch (error) { if (image) await del(image.url).catch(() => {}); throw error; }
  await del(record.metadataUrl).catch(() => {});
  if (image) await del(record.photo.src).catch(() => {});
  return photo;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  if (!galleryStorageReady()) throw new Error('Gallery storage is not configured on Vercel.');
  if (!blobEnabled()) return deleteLocalGalleryPhoto(id);
  const records = (await blobRecords()).filter(record => record.photo.id === id);
  if (!records.length) return false;
  await del(records.map(record => record.metadataUrl));
  await del([...new Set(records.map(record => record.photo.src))]).catch(() => {});
  return true;
}
