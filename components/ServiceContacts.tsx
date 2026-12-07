type ServiceContactsProps = { shared?: boolean };

export function ServiceContacts({ shared = false }: ServiceContactsProps) {
  return <div className="service-contacts">
    <div className="eyebrow">Your contacts</div>
    <p><strong>Dr. Vidya Nandagopal</strong>{shared ? ' · Founder and strategic lead' : ' · Principal contact'}<br />
      <a href="mailto:drvidya@tercelae.com">drvidya@tercelae.com ↗</a></p>
    {shared && <p><strong>Sharmila</strong> · Works closely with Dr. Vidya across projects<br />
      <a href="mailto:sharmila@tercelae.com">sharmila@tercelae.com ↗</a></p>}
  </div>;
}
