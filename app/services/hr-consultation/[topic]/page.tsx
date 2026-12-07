import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {hrTopics,hrTopicHref} from '@/lib/hr-content';
import {ServiceContacts} from '@/components/ServiceContacts';

type Props={params:Promise<{topic:string}>};
export function generateStaticParams(){return hrTopics.map(topic=>({topic:topic.slug}))}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {topic}=await params;
  const item=hrTopics.find(entry=>entry.slug===topic);
  return {title:item?`${item.title} | HR Consultation`:'HR Consultation',description:item?.short};
}
export default async function HrTopicPage({params}:Props){
  const {topic}=await params;
  const item=hrTopics.find(entry=>entry.slug===topic);
  if(!item)notFound();
  const related=hrTopics.filter(entry=>entry.slug!==item.slug);
  return <>
    <section className="detail-hero dark-section hr-topic-hero"><div className="copy"><Link href="/services/hr-consultation" className="hr-back">← HR Consultation</Link><div className="eyebrow">HR Consultation · {item.number}</div><h1>{item.title}</h1><p>{item.short}</p><Link href="/contact?interest=hr" className="btn gold">Discuss This Service ↗</Link></div><div className="image"><Image src={item.image} alt={`Illustrative photograph for ${item.title}`} fill priority sizes="(max-width: 768px) 100vw, 53vw"/></div></section>
    <section className="inner-section light-section"><div className="container two-col"><div><div className="eyebrow">The opportunity</div><h2 className="section-title">Make progress<br/>that <em>people feel.</em></h2><p className="hr-audience">{item.audience}</p></div><div className="inner-copy"><p>{item.challenge}</p></div></div></section>
    <section className="inner-section dark-section"><div className="container"><div className="eyebrow">What we can support</div><h2 className="section-title">Focused work.<br/><em>Practical value.</em></h2><div className="hr-focus-grid">{item.focus.map((focus,index)=><article key={focus}><span>{String(index+1).padStart(2,'0')}</span><h3>{focus}</h3></article>)}</div></div></section>
    <section className="inner-section light-section"><div className="container two-col"><div><div className="eyebrow">Our approach</div><h2 className="section-title">Built with your<br/><em>organisation.</em></h2></div><div className="inner-copy"><p>{item.approach}</p><div className="hr-outcome"><span className="eyebrow">What this makes possible</span><p>{item.outcome}</p></div><ServiceContacts shared/><Link href="/contact?interest=hr" className="btn gold">Start a Conversation ↗</Link></div></div></section>
    <section className="inner-section dark-section"><div className="container"><div className="eyebrow">Explore further</div><h2 className="section-title">The wider <em>HR picture.</em></h2><div className="hr-related">{related.map(entry=><Link key={entry.slug} href={hrTopicHref(entry.slug)}><span>{entry.number}</span><strong>{entry.title}</strong><span aria-hidden="true">↗</span></Link>)}</div><Link href="/services/hr-consultation" className="btn outline hr-all-link">View All HR Services ↗</Link></div></section>
  </>;
}
