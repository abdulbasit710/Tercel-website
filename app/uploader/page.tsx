import type { Metadata } from 'next';
import { GalleryManager } from '@/components/GalleryManager';

export const metadata: Metadata = {
  title: 'Gallery Uploader',
  robots: { index: false, follow: false },
};

export default function Uploader() {
  return <>
    <section className="inner-hero dark-section gold-swoop"><div className="container"><div className="eyebrow">Gallery management</div><h1>Upload and manage<br/><em>photographs.</em></h1><p>Add images, update captions or pictures, and remove photos from the public Gallery.</p></div></section>
    <GalleryManager/>
  </>;
}
