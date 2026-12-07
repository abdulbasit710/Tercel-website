'use client';

import { useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';

const interests = [
  'Emiratization & National Talent',
  'Executive Education',
  'Coaching & Advisory',
  'HR Consultation',
  'Founder’s Story',
  'Leadership Development',
  'Youth Employability',
  'Other',
] as const;

function initialInterest(value: string | null) {
  if (value === 'book' || value === 'founder') return 'Founder’s Story';
  if (value === 'coaching') return 'Coaching & Advisory';
  if (value === 'hr') return 'HR Consultation';
  if (value?.startsWith('Emiratization')) return 'Emiratization & National Talent';
  if (value?.startsWith('Executive Education')) return 'Executive Education';
  if (value?.startsWith('Youth Employability')) return 'Youth Employability';
  return interests.find(item => item === value) ?? '';
}

export function ContactForm() {
  const params = useSearchParams();
  const [interest, setInterest] = useState(() => initialInterest(params.get('interest')));
  const [status, setStatus] = useState('');
  const shared = interest === 'HR Consultation' || interest === 'Executive Education';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const subject = `TERCEL enquiry: ${interest}`;
    const body = `Name: ${data.get('name')}\nWork email: ${data.get('email')}\nOrganisation: ${data.get('organisation')}\nService interest: ${interest}\n\nMessage:\n${data.get('message')}`;
    const recipients = shared ? 'drvidya@tercelae.com,sharmila@tercelae.com' : 'drvidya@tercelae.com';
    setStatus('Your email application should open with a draft. Please send it there to complete your enquiry.');
    window.location.href = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return <form className="contact-form" onSubmit={submit}>
    <div className="field-grid"><div className="field"><label htmlFor="name">Name *</label><input id="name" name="name" autoComplete="name" required/></div><div className="field"><label htmlFor="email">Work email *</label><input id="email" name="email" type="email" autoComplete="email" required/></div></div>
    <div className="field"><label htmlFor="organisation">Organisation *</label><input id="organisation" name="organisation" autoComplete="organization" required/></div>
    <div className="field"><label htmlFor="interest">Service interest *</label><select id="interest" name="interest" value={interest} onChange={event => setInterest(event.target.value)} required><option value="" disabled>Select an area</option>{interests.map(item => <option key={item}>{item}</option>)}</select></div>
    {interest && <p className="recipient-note">Your enquiry will be addressed to {shared ? 'Dr. Vidya and Sharmila' : 'Dr. Vidya'}.</p>}
    <div className="field"><label htmlFor="message">How can we help? *</label><textarea id="message" name="message" required minLength={10}/></div>
    <label className="consent"><input type="checkbox" required/><span>I agree to share these details with TERCEL so they can respond to my enquiry. *</span></label>
    <button className="btn gold" type="submit">Prepare Email Enquiry ↗</button>
    <p className="form-note">This opens your email application with a prepared message. Please press send there to complete your enquiry.</p>
    {status && <p className="form-note" role="status">{status}</p>}
  </form>;
}
