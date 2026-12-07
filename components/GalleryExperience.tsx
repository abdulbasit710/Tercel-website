'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { GalleryPhoto } from '@/lib/gallery';

export function GalleryExperience({ photos }: { photos: GalleryPhoto[] }) {
  const [active, setActive] = useState<number | null>(null);
  const isOpen = active !== null;
  const closeButton = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null);
      if (event.key === 'ArrowRight') setActive(current => current === null ? null : (current + 1) % photos.length);
      if (event.key === 'ArrowLeft') setActive(current => current === null ? null : (current - 1 + photos.length) % photos.length);
      if (event.key === 'Tab') {
        const dialog = document.querySelector<HTMLElement>('.gallery-lightbox');
        const focusable = dialog?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      lastTrigger.current?.focus();
    };
  }, [isOpen, photos.length]);

  const selected = active === null ? null : photos[active];
  return <section className="inner-section light-section gallery-section"><div className="container">
    {photos.length ? <>
      <div className="gallery-intro"><div><div className="eyebrow">The collection</div><h2 className="section-title">A closer look at<br/><em>our world.</em></h2></div><div className="gallery-intro-aside"><span>{String(photos.length).padStart(2, '0')} / moments</span><p>Explore the photographs below. Select any image to view it in full.</p></div></div>
      <div className="gallery-showcase">{photos.map((photo, index) => <figure className={`gallery-tile ${index === 0 ? 'gallery-tile-featured' : ''}`} key={photo.id}><button type="button" className="gallery-tile-button" onClick={event => { lastTrigger.current = event.currentTarget; setActive(index); }} aria-label={`View ${photo.caption} in full`}><span className="gallery-tile-image"><Image src={photo.src} alt={photo.alt} fill unoptimized sizes={index === 0 ? '(max-width: 768px) 100vw, 90vw' : '(max-width: 768px) 100vw, 45vw'} priority={index === 0}/></span><span className="gallery-open">View image <span aria-hidden="true">↗</span></span></button><figcaption><span>{String(index + 1).padStart(2, '0')}</span><strong>{photo.caption}</strong></figcaption></figure>)}</div>
    </> : <div className="gallery-empty"><div className="eyebrow">Coming soon</div><h2 className="section-title">Our gallery is<br/><em>taking shape.</em></h2><p>Photographs from TERCEL&apos;s work and events will appear here soon.</p></div>}
    {selected && <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`Gallery image: ${selected.caption}`} onMouseDown={event => { if (event.target === event.currentTarget) setActive(null); }}><div className="gallery-lightbox-inner"><div className="gallery-lightbox-top"><span>{String(active! + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span><button ref={closeButton} type="button" onClick={() => setActive(null)} aria-label="Close image viewer">Close ×</button></div><div className={`gallery-lightbox-stage ${photos.length === 1 ? 'is-single' : ''}`}>{photos.length > 1 && <button type="button" className="gallery-lightbox-prev" onClick={() => setActive((active! - 1 + photos.length) % photos.length)} aria-label="Previous image">←</button>}<div className="gallery-lightbox-image"><Image src={selected.src} alt={selected.alt} fill unoptimized sizes="95vw"/></div>{photos.length > 1 && <button type="button" className="gallery-lightbox-next" onClick={() => setActive((active! + 1) % photos.length)} aria-label="Next image">→</button>}</div><div className="gallery-lightbox-caption"><span>TERCEL Gallery</span><p>{selected.caption}</p></div></div></div>}
  </div></section>;
}
