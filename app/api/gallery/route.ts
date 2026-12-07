import { galleryPasswordConfigured, galleryPasswordMatches, galleryStorageReady, listGalleryPhotos, saveGalleryPhoto } from '@/lib/gallery';

export const runtime = 'nodejs';

export async function GET() {
  return Response.json({ photos: await listGalleryPhotos() }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!galleryPasswordConfigured()) return Response.json({ error: 'The gallery password is not configured on this deployment.' }, { status: 503 });
  if (!galleryPasswordMatches(request.headers.get('x-gallery-password'))) {
    return Response.json({ error: 'Incorrect gallery password.' }, { status: 401 });
  }
  if (!galleryStorageReady()) return Response.json({ error: 'Firebase gallery storage is not configured on this deployment.' }, { status: 503 });
  if (Number(request.headers.get('content-length')) > 4.2 * 1024 * 1024) {
    return Response.json({ error: 'Choose an image under 4 MB.' }, { status: 413 });
  }
  try {
    const form = await request.formData();
    const file = form.get('image');
    const caption = form.get('caption');
    if (!(file instanceof File) || typeof caption !== 'string') {
      return Response.json({ error: 'Choose an image to upload.' }, { status: 400 });
    }
    const photo = await saveGalleryPhoto(file, caption);
    return Response.json({ photo }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Choose')) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
