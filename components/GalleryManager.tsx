'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import type { GalleryPhoto } from '@/lib/gallery';

async function responseBody(response: Response) {
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'The request failed.');
  return body;
}

function ManagedPhoto({ photo, onUpdate, onDelete }: {
  photo: GalleryPhoto;
  onUpdate: (photo: GalleryPhoto) => void;
  onDelete: (id: string) => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage('Saving changes…');
    try {
      const result = await responseBody(await fetch(`/api/gallery/${photo.id}`, {
        method: 'PATCH',
        body: new FormData(form),
      }));
      onUpdate(result.photo as GalleryPhoto);
      const fileInput = form.elements.namedItem('image');
      if (fileInput instanceof HTMLInputElement) fileInput.value = '';
      setMessage('Changes saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${photo.caption}” from the gallery?`)) return;
    setBusy(true);
    setMessage('Deleting photograph…');
    try {
      await responseBody(await fetch(`/api/gallery/${photo.id}`, {
        method: 'DELETE',
      }));
      onDelete(photo.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Delete failed.');
      setBusy(false);
    }
  }

  return <article className="gallery-manage-card"><div className="gallery-image"><Image src={photo.src} alt={photo.alt} fill unoptimized sizes="(max-width: 768px) 100vw, 33vw"/></div><form onSubmit={update}>
    <div className="field"><label htmlFor={`caption-${photo.id}`}>Caption *</label><input id={`caption-${photo.id}`} name="caption" value={caption} onChange={event => setCaption(event.target.value)} maxLength={120} required/></div>
    <div className="field"><label htmlFor={`replace-${photo.id}`}>Replace picture (optional)</label><input id={`replace-${photo.id}`} name="image" type="file" accept="image/jpeg,image/png,image/webp"/></div>
    <div className="gallery-manage-actions"><button className="btn gold" type="submit" disabled={busy}>Save Changes</button><button className="gallery-delete" type="button" onClick={remove} disabled={busy}>Delete</button></div>
    {message && <p className="form-note" role="status">{message}</p>}
  </form></article>;
}

export function GalleryManager() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('Checking password…');
    try {
      const result = await responseBody(await fetch('/api/gallery/admin', {
        headers: { 'x-gallery-password': password.trim() },
        cache: 'no-store',
      }));
      setPhotos(result.photos as GalleryPhoto[]);
      setAuthenticated(true);
      setPassword('');
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage('Uploading photograph…');
    try {
      const result = await responseBody(await fetch('/api/gallery', {
        method: 'POST',
        body: new FormData(form),
      }));
      setPhotos(current => [result.photo as GalleryPhoto, ...current]);
      form.reset();
      setMessage('Photograph added to the Gallery.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="inner-section light-section"><div className="container">
    {!authenticated ? <div className="uploader-login"><div className="eyebrow">Private uploader</div><h2 className="section-title">Enter your<br/><em>gallery password.</em></h2><form onSubmit={signIn}><div className="field"><label htmlFor="uploader-password">Password</label><input id="uploader-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required/></div><button className="gallery-signout" type="button" onClick={() => setShowPassword(current => !current)} aria-pressed={showPassword}>{showPassword ? 'Hide password' : 'Show password'}</button><div><button className="btn gold" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Open Uploader ↗'}</button></div>{message && <p className="form-note" role="status">{message}</p>}</form></div> : <>
      <div className="uploader-heading"><div><div className="eyebrow">Gallery uploader</div><h2 className="section-title">Manage your<br/><em>photographs.</em></h2></div><div className="uploader-heading-actions"><Link href="/gallery" className="btn outline dark-outline">View Gallery ↗</Link><button type="button" className="gallery-signout" onClick={() => { void fetch('/api/gallery/admin', { method: 'DELETE' }); setAuthenticated(false); setPassword(''); setPhotos([]); setMessage(''); }}>Sign out</button></div></div>
      <form className="uploader-add" onSubmit={add}><h3>Add a photograph</h3><p>Select a JPG, PNG or WebP image up to 4 MB. Your photo will show in the public Gallery after saving.</p><div className="uploader-add-fields"><div className="field"><label htmlFor="new-gallery-image">Photograph *</label><input id="new-gallery-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required/></div><div className="field"><label htmlFor="new-gallery-caption">Caption</label><input id="new-gallery-caption" name="caption" maxLength={120} placeholder="e.g. Leadership workshop in Dubai"/></div></div><button className="btn gold" type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Add to Gallery ↗'}</button>{message && <p className="form-note" role="status">{message}</p>}</form>
      <div className="uploader-list-heading"><h3>Saved photographs</h3><span>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</span></div>
      {photos.length ? <div className="gallery-manage-grid">{photos.map(photo => <ManagedPhoto key={photo.id} photo={photo} onUpdate={updated => setPhotos(current => current.map(item => item.id === updated.id ? updated : item))} onDelete={id => setPhotos(current => current.filter(item => item.id !== id))}/>)}</div> : <p className="uploader-empty">No photographs yet. Add your first one above.</p>}
    </>}
  </div></section>;
}
