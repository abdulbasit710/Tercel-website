import { galleryPasswordConfigured, galleryPasswordMatches, galleryStorageReady, listGalleryPhotos } from '@/lib/gallery';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  if (!galleryPasswordConfigured()) return Response.json({ error: 'The gallery password is not configured on this deployment.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (!galleryPasswordMatches(request.headers.get('x-gallery-password'))) {
    return Response.json({ error: 'Incorrect gallery password.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!galleryStorageReady()) return Response.json({ error: 'Firebase gallery storage is not configured on this deployment.' }, { status: 503 });
  return Response.json({ photos: await listGalleryPhotos() }, { headers: { 'Cache-Control': 'no-store' } });
}
