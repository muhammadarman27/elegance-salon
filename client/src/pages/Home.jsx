import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarCheck, Clock, Heart, Scissors, Sparkles } from 'lucide-react';
import api from '../services/api';
import BookingModal from '../components/BookingModal';
import { StarRating } from '../components/ui';
import { money, toDateStr } from '../utils/format';

// Placeholder photography - replace with your own assets or set `image` on each Service in the DB
const IMAGES = {
  hero: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80',
  Hair: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=700&q=80',
  Nails: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=700&q=80',
  Skin: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=700&q=80',
  Bridal: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=700&q=80',
};

// Shown only if the API has no services yet (e.g. before seeding)
const DEMO_SERVICES = [
  { name: 'Signature Haircut', category: 'Hair', price: 2500, duration: 45, description: 'Consultation, precision cut and blow-dry.' },
  { name: 'Global Hair Colour', category: 'Hair', price: 9000, duration: 120, description: 'Full-head colour with premium dyes.' },
  { name: 'Gel Manicure', category: 'Nails', price: 3000, duration: 60, description: 'Shape, care and long-wear colour.' },
  { name: 'Hydra Facial', category: 'Skin', price: 6500, duration: 60, description: 'Deep cleanse and hydration.' },
];
const DEMO_REVIEWS = [
  { _id: 'd1', name: 'Hira S.', rating: 5, comment: 'The best haircut I have had in years. Spotless salon and a genuinely warm team.' },
  { _id: 'd2', name: 'Mehwish R.', rating: 5, comment: 'Flawless bridal makeup that lasted the whole night. Highly recommended.' },
  { _id: 'd3', name: 'Zainab A.', rating: 4, comment: 'Quick online booking and my appointment started right on time.' },
];

function ServiceImage({ category, src, alt }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return <div className="flex h-full w-full items-center justify-center bg-brand-100"><Scissors className="h-10 w-10 text-brand-400" /></div>;
  return <img src={src || IMAGES[category] || IMAGES.Hair} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />;
}

export default function Home() {
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [modal, setModal] = useState(false);
  const [quick, setQuick] = useState({ service: '', date: '' });

  useEffect(() => {
    api.get('/public/services').then((r) => setServices(r.data.services)).catch(() => {});
    api.get('/public/testimonials').then((r) => setReviews(r.data.testimonials)).catch(() => {});
  }, []);

  const shownServices = services.length ? services : DEMO_SERVICES;
  const shownReviews = reviews.length ? reviews : DEMO_REVIEWS;
  const open = () => setModal(true);

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      {/* FIX 1: removed `overflow-hidden` so the booking strip below is no longer clipped */}
      <section className="relative bg-ink text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-32 pt-14 sm:px-6 lg:grid-cols-2 lg:pb-36 lg:pt-20">
          <div>
            <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              Leave looking like the best version of your day.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-white/70">
              Unhurried appointments, a stylist matched to you, and colour, skin and nail work that holds up long after you leave the chair.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={open} className="btn bg-brass px-6 py-3 text-base text-ink hover:bg-amber-400">Book an appointment</button>
              <a href="#services" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">See services</a>
            </div>
          </div>
          {/* Arched "mirror" frame */}
          <div className="mx-auto w-full max-w-md">
            <div className="aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-brass/70 bg-brand-900">
              <img src={IMAGES.hero} alt="Elegance Salon interior" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
            </div>
          </div>
        </div>

        {/* Quick booking strip */}
        {/* FIX 2: added `z-10` so the strip sits above the next section */}
        <div className="absolute inset-x-0 bottom-0 z-10 translate-y-1/2 px-4">
          <div className="mx-auto grid max-w-4xl gap-3 rounded-2xl bg-white p-4 text-gray-800 shadow-xl sm:grid-cols-[1fr_1fr_auto]">
            <select className="input" value={quick.service} onChange={(e) => setQuick({ ...quick, service: e.target.value })} aria-label="Service">
              <option value="">Any service…</option>
              {services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
            <input type="date" className="input" min={toDateStr(new Date())} value={quick.date} onChange={(e) => setQuick({ ...quick, date: e.target.value })} aria-label="Date" />
            <button onClick={open} className="btn-primary px-6"><CalendarCheck className="h-4 w-4" /> Check availability</button>
          </div>
        </div>
      </section>

      {/* ---------------- SERVICES ---------------- */}
      <section id="services" className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6">
        <div className="max-w-xl">
          <h2 className="font-display text-4xl text-ink sm:text-5xl">What we do best</h2>
          <p className="mt-3 text-gray-600">Every service starts with a short consultation, so the result is yours, not a template.</p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {shownServices.slice(0, 8).map((s) => (
            <article key={s._id || s.name} className="group overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="aspect-[4/3] overflow-hidden"><ServiceImage category={s.category} src={s.image} alt={s.name} /></div>
              <div className="p-4">
                <p className="text-xs font-semibold text-brand-600">{s.category}</p>
                <h3 className="mt-1 text-lg font-bold text-ink">{s.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-gray-500">{s.description}</p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="font-bold text-ink">{money(s.price)}</span>
                  <span className="flex items-center gap-1 text-gray-400"><Clock className="h-3.5 w-3.5" /> {s.duration} min</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- PROMISES ---------------- */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          {[
            { icon: Award, t: 'Certified stylists', d: 'Every stylist is trained in the techniques they perform, and we keep training them.' },
            { icon: Sparkles, t: 'Premium products only', d: 'Ammonia-free colour, salon-grade skincare and tools sterilised between every client.' },
            { icon: Heart, t: 'Remembered preferences', d: 'We keep your stylist, product and allergy notes so every visit picks up where the last one ended.' },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50"><Icon className="h-6 w-6 text-brand-600" /></div>
              <div><h3 className="font-bold text-ink">{t}</h3><p className="mt-1 text-sm text-gray-500">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="font-display text-4xl text-ink sm:text-5xl">Kind words from our clients</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {shownReviews.slice(0, 3).map((r) => (
            <figure key={r._id} className="card flex flex-col">
              <StarRating value={r.rating} size={18} />
              <blockquote className="mt-4 flex-1 text-gray-700">{r.comment}</blockquote>
              <figcaption className="mt-5 text-sm font-bold text-ink">{r.name}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 text-sm text-gray-500">Visited us recently? <Link to="/feedback" className="font-semibold text-brand-700 underline">Tell us how it went.</Link></p>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="bg-brand-800 py-16 text-center text-white">
        <h2 className="font-display text-4xl sm:text-5xl">Your chair is waiting.</h2>
        <p className="mx-auto mt-3 max-w-md text-white/70">Pick a service, see live availability, and book in under a minute.</p>
        <button onClick={open} className="btn mt-8 bg-brass px-8 py-3 text-base text-ink hover:bg-amber-400">Book now</button>
      </section>

      <BookingModal open={modal} onClose={() => setModal(false)} services={services} initialServiceId={quick.service} initialDate={quick.date} />
    </>
  );
}