import { deleteGalleryPhoto, galleryPasswordConfigured, galleryPasswordMatches, galleryStorageReady, updateGalleryPhoto } from '@/lib/gallery';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

function unauthorized() {
  return Response.json({ error: 'Incorrect gallery password.' }, { status: 401 });
}

export async function PATCH(request: Request, { params }: Context) {
  if (!galleryPasswordConfigured()) return Response.json({ error: 'The gallery password is not configured on this deployment.' }, { status: 503 });
  if (!galleryPasswordMatches(request.headers.get('x-gallery-password'))) return unauthorized();
  if (!galleryStorageReady()) return Response.json({ error: 'Firebase gallery storage is not configured on this deployment.' }, { status: 503 });
  if (Number(request.headers.get('content-length')) > 4.2 * 1024 * 1024) {
    return Response.json({ error: 'Choose an image under 4 MB.' }, { status: 413 });
  }
  try {
    const { id } = await params;
    const form = await request.formData();
    const caption = form.get('caption');
    const image = form.get('image');
    if (typeof caption !== 'string' || (image !== null && !(image instanceof File))) {
      return Response.json({ error: 'Enter a caption and choose a valid image.' }, { status: 400 });
    }
    const photo = await updateGalleryPhoto(id, caption, image instanceof File && image.size > 0 ? image : null);
    if (!photo) return Response.json({ error: 'Photograph not found.' }, { status: 404 });
    return Response.json({ photo }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith('Choose') || error.message.startsWith('Enter'))) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: 'Update failed. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  if (!galleryPasswordConfigured()) return Response.json({ error: 'The gallery password is not configured on this deployment.' }, { status: 503 });
  if (!galleryPasswordMatches(request.headers.get('x-gallery-password'))) return unauthorized();
  if (!galleryStorageReady()) return Response.json({ error: 'Firebase gallery storage is not configured on this deployment.' }, { status: 503 });
  const { id } = await params;
  try {
    const deleted = await deleteGalleryPhoto(id);
    return deleted ? new Response(null, { status: 204 }) : Response.json({ error: 'Photograph not found.' }, { status: 404 });
  } catch {
    return Response.json({ error: 'Delete failed. Please try again.' }, { status: 500 });
  }
}
