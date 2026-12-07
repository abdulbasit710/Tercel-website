import type { Metadata } from 'next';
import { GalleryExperience } from '@/components/GalleryExperience';
import { listGalleryPhotos } from '@/lib/gallery';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Photographs from TERCEL and Dr. Vidya Nandagopal’s work.',
};

export default async function Gallery() {
  const photos = await listGalleryPhotos();
  return <>
    <section className="inner-hero dark-section gold-swoop"><div className="container"><div className="eyebrow">Gallery</div><h1>Moments worth<br/><em>sharing.</em></h1><p>A place for photographs from our work, events and community.</p></div></section>
    <GalleryExperience photos={photos}/>
  </>;
}
