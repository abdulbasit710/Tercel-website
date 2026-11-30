import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {services,serviceHref} from '@/lib/content';

export const metadata:Metadata={title:'Services',description:'Explore TERCEL services in Emiratization, executive education, coaching, youth employability and HR consultation.'};
export default function Services(){return <>
  <section className="inner-hero dark-section gold-swoop"><div className="container"><div className="eyebrow">Our expertise</div><h1>Human capital,<br/><em>thoughtfully developed.</em></h1><p>Five connected practices bring together strategic guidance, specialist delivery and practical support for people and organisations.</p></div></section>
  <section className="inner-section dark-section"><div className="container cards-grid">{services.map(service=><article className="service-card" key={service.slug}><div className="card-photo"><Image src={service.image} alt={`Illustrative photograph for ${service.tab}`} fill sizes="(max-width: 768px) 100vw, 50vw"/></div><div className="card-copy"><span>{service.number}</span><h2>{service.title}</h2><p>{service.short}</p><Link href={serviceHref(service.slug)}>Explore this service ↗</Link></div></article>)}</div></section>
  <section className="inner-section light-section"><div className="container two-col"><div><div className="eyebrow">Working together</div><h2 className="section-title">The right expertise<br/>for <em>your priorities.</em></h2></div><div className="inner-copy"><p>Some needs call for a focused programme. Others span talent, leadership and the HR systems that support both. TERCEL shapes each engagement around the organisation and draws on its core team where specialist capability is needed.</p><Link href="/contact" className="btn gold">Discuss your priorities ↗</Link></div></div></section>
</>}
