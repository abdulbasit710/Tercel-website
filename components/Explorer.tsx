'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useRef,useState} from 'react';
import {services,serviceHref} from '@/lib/content';

export function Explorer(){
  const [index,setIndex]=useState(0);
  const tabs=useRef<(HTMLButtonElement|null)[]>([]);
  const service=services[index];
  const select=(next:number,focus=false)=>{
    const target=(next+services.length)%services.length;
    setIndex(target);
    if(focus)tabs.current[target]?.focus();
  };
  return <section id="expertise" className="explorer dark-section"><div className="container">
    <div className="eyebrow">Expertise explorer</div>
    <h2 className="section-title">What would you like<br/>to <em>move forward?</em></h2>
    <div className="service-tabs" role="tablist" aria-label="Explore services">{services.map((item,i)=><button ref={el=>{tabs.current[i]=el}} key={item.slug} id={`tab-${item.slug}`} type="button" role="tab" aria-selected={i===index} aria-controls="service-panel" tabIndex={i===index?0:-1} className={i===index?'selected':''} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();select(i+1,true)}if(e.key==='ArrowLeft'){e.preventDefault();select(i-1,true)}if(e.key==='Home'){e.preventDefault();select(0,true)}if(e.key==='End'){e.preventDefault();select(services.length-1,true)}}}>{item.tab}</button>)}</div>
    <div id="service-panel" role="tabpanel" aria-labelledby={`tab-${service.slug}`} tabIndex={0} className="service-panel" key={service.slug}><div className="service-copy"><div className="service-heading"><span className="service-number">{service.number}</span><h3>{service.title}</h3></div><p>{service.short}</p><ul>{service.deliverables.map((item,i)=><li key={item}><span className="list-icon" aria-hidden="true">{['✧','♧','◆','◇'][i%4]}</span>{item}</li>)}</ul><Link href={serviceHref(service.slug)} className="btn gold">Explore {service.tab.toLowerCase()} <span aria-hidden="true">↗</span></Link></div><div className="service-photo"><Image src={service.image} alt="Illustrative scene for this service" fill sizes="(max-width: 768px) 100vw, 50vw"/></div></div>
    <div className="explorer-controls"><span>{service.number} / {String(services.length).padStart(2,'0')}</span><div className="progress"><span style={{width:`${(index+1)*100/services.length}%`}}/></div><button type="button" aria-label="Previous service" onClick={()=>select(index-1)}>←</button><button type="button" aria-label="Next service" onClick={()=>select(index+1)}>→</button></div>
  </div></section>;
}
