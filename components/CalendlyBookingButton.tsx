'use client';

import Script from 'next/script';
import {useEffect,useState} from 'react';

const bookingUrl='https://calendly.com/abubakarbusiness2000/30min';

declare global {
  interface Window {
    Calendly?: {initPopupWidget:(options:{url:string})=>void};
  }
}

export function CalendlyBookingButton({className='btn gold',children='Book an Introductory Conversation ↗'}:{className?:string,children?:React.ReactNode}){
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    if(document.getElementById('calendly-widget-styles'))return;
    const stylesheet=document.createElement('link');
    stylesheet.id='calendly-widget-styles';
    stylesheet.rel='stylesheet';
    stylesheet.href='https://assets.calendly.com/assets/external/widget.css';
    document.head.appendChild(stylesheet);
  },[]);

  return <>
    <Script src="https://assets.calendly.com/assets/external/widget.js" strategy="afterInteractive" onReady={()=>setReady(true)}/>
    <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className={className} onClick={event=>{
      if(ready&&window.Calendly){
        event.preventDefault();
        window.Calendly.initPopupWidget({url:bookingUrl});
      }
    }}>{children}</a>
  </>;
}
