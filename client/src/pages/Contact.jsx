import { Clock, Mail, MapPin, Phone } from 'lucide-react';

// >>> Edit these with your real organisation details <<<
const COMPANY = {
  name: 'Elegance Salon',
  developer: 'Elegance Tech Solutions',
  email: 'hello@elegancesalon.com',
  supportEmail: 'support@elegancetech.pk',
  phone: '+92 21 3555 0100',
  mobile: '+92 300 1234567',
  address: '12 Clifton Block 5, Karachi, Sindh, Pakistan',
  hours: ['Monday – Saturday: 10:00 am – 7:00 pm', 'Sunday: Closed'],
};

export default function Contact() {
  const items = [
    { icon: MapPin, title: 'Visit us', lines: [COMPANY.address] },
    { icon: Phone, title: 'Call us', lines: [COMPANY.phone, COMPANY.mobile] },
    { icon: Mail, title: 'Email', lines: [COMPANY.email, `Software support: ${COMPANY.supportEmail}`] },
    { icon: Clock, title: 'Opening hours', lines: COMPANY.hours },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-5xl text-ink">Get in touch</h1>
      <p className="mt-3 max-w-xl text-gray-600">Questions about a service, a bridal booking or this system? Reach us any way that suits you.</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map(({ icon: Icon, title, lines }) => (
            <div key={title} className="card">
              <Icon className="h-6 w-6 text-brand-600" />
              <h2 className="mt-3 font-bold text-ink">{title}</h2>
              {lines.map((l) => <p key={l} className="mt-1 text-sm text-gray-600">{l}</p>)}
            </div>
          ))}
          <p className="text-xs text-gray-400 sm:col-span-2">Software developed by {COMPANY.developer}.</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <iframe
            title="Salon location"
            className="h-full min-h-[360px] w-full"
            loading="lazy"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(COMPANY.address)}&output=embed`}
          />
        </div>
      </div>
    </div>
  );
}
