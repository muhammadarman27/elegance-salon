import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Mail, MapPin, Menu, Phone, Scissors, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/contact', label: 'Contact' },
  { to: '/feedback', label: 'Feedback' },
];

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const linkCls = ({ isActive }) =>
    `text-sm font-semibold transition ${isActive ? 'text-brand-700' : 'text-gray-600 hover:text-brand-700'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <Scissors className="h-6 w-6 text-brand-600" />
            <span className="font-display text-2xl text-ink">Elegance Salon</span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>{l.label}</NavLink>)}
            <Link to={user ? '/dashboard' : '/login'} className="btn-primary">{user ? 'Dashboard' : 'Staff Login'}</Link>
          </nav>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
        {open && (
          <div className="flex flex-col gap-4 border-t border-gray-100 bg-white px-4 py-4 md:hidden">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkCls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            <Link to={user ? '/dashboard' : '/login'} className="btn-primary" onClick={() => setOpen(false)}>{user ? 'Dashboard' : 'Staff Login'}</Link>
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="bg-ink text-white/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <p className="font-display text-3xl text-white">Elegance Salon</p>
            <p className="mt-3 max-w-xs text-sm">Hair, skin, nails and bridal artistry, delivered by people who care how you leave.</p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brass" /> 12 Clifton Block 5, Karachi</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brass" /> +92 21 3555 0100</p>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brass" /> hello@elegancesalon.com</p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Hours</p>
            <p>Mon – Sat: 10:00 am – 7:00 pm</p>
            <p>Sunday: Closed</p>
          </div>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Elegance Salon. Aptech eProject.</p>
      </footer>
    </div>
  );
}
