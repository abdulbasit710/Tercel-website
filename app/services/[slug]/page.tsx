import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {notFound,permanentRedirect} from 'next/navigation';
import {services} from '@/lib/content';
import {HrConsultation} from '@/components/HrConsultation';
import {ServiceContacts} from '@/components/ServiceContacts';

export function generateStaticParams(){return services.map(service=>({slug:service.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const service=services.find(item=>item.slug===slug);return {title:service?.title||'Service',description:service?.short}}
export default async function ServiceDetail({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  if(slug==='coaching-advisory')permanentRedirect('/coaching');
  const service=services.find(item=>item.slug===slug);
  if(!service)notFound();
  if(slug==='hr-consultation')return <HrConsultation/>;
  const sharedContact=slug==='executive-education';
  const contactHref=`/contact?interest=${encodeURIComponent(service.title)}`;
  return <>
    <section className="detail-hero dark-section"><div className="copy"><div className="eyebrow">Our expertise · {service.number}</div><h1>{service.title}</h1><p>{service.short}</p><Link href={contactHref} className="btn gold">Discuss Your Priorities ↗</Link></div><div className="image"><Image src={service.image} alt={`Illustrative photograph for ${service.tab}`} fill priority sizes="(max-width: 768px) 100vw, 53vw"/></div></section>
    <section className="detail-section light-section"><div className="container two-col"><div><div className="eyebrow">Who this is for</div><h2 className="section-title">Built for your<br/><em>context.</em></h2><p className="inner-copy">{service.audience}</p></div><div><div className="eyebrow">Challenges we address</div><ul className="detail-list">{service.challenges.map(item=><li key={item}>{item}</li>)}</ul></div></div></section>
    <section className="detail-section dark-section"><div className="container"><div className="eyebrow">What we can shape together</div><h2 className="section-title">Practical work.<br/><em>Clear outcomes.</em></h2><div className="numbered">{service.deliverables.map((item,i)=><article key={item}><b>{String(i+1).padStart(2,'0')}</b><h3>{item}</h3></article>)}</div></div></section>
    <section className="detail-section light-section"><div className="container two-col"><div><div className="eyebrow">Engagement approach</div><h2 className="section-title">A considered<br/><em>starting point.</em></h2></div><div className="inner-copy"><p>{service.approach}</p><h3>Can this be tailored?</h3><p>Yes. We discuss scope, format and useful measures with you before shaping an engagement.</p><h3>How do we begin?</h3><p>Start with a conversation about your priorities, people and context.</p><ServiceContacts shared={sharedContact}/><Link href={contactHref} className="btn gold">Start a Conversation ↗</Link></div></div></section>
  </>;
}
