import { clearGallerySessionCookie, galleryPasswordConfigured, galleryPasswordMatches, gallerySessionCookie, galleryStorageReady, listGalleryPhotos } from '@/lib/gallery';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  if (!galleryPasswordConfigured()) return Response.json({ error: 'The gallery password is not configured on this deployment.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (!galleryPasswordMatches(request.headers.get('x-gallery-password'))) {
    return Response.json({ error: 'Incorrect gallery password.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!galleryStorageReady()) return Response.json({ error: 'Gallery storage is not configured on Vercel.' }, { status: 503 });
  return Response.json({ photos: await listGalleryPhotos() }, { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': gallerySessionCookie() } });
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: { 'Set-Cookie': clearGallerySessionCookie() } });
}
