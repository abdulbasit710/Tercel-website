import { readGalleryImage } from '@/lib/gallery';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const image = await readGalleryImage(name);
  if (!image) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(image.buffer), {
    headers: { 'Content-Type': image.mime, 'Content-Length': String(image.buffer.length), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
