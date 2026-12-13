import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Menu, Package, Scissors, UserCog, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES, ROLE_LABEL } from '../utils/constants';
import { initials } from '../utils/format';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { ADMIN, RECEPTIONIST, STYLIST } = ROLES;

  const nav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [ADMIN, RECEPTIONIST, STYLIST] },
    { to: '/appointments', label: 'Appointments', icon: CalendarDays, roles: [ADMIN, RECEPTIONIST, STYLIST] },
    { to: '/clients', label: 'Clients', icon: Users, roles: [ADMIN, RECEPTIONIST] },
    { to: '/inventory', label: 'Inventory', icon: Package, roles: [ADMIN, RECEPTIONIST] },
    { to: '/staff', label: user.role === STYLIST ? 'My Earnings' : 'Staff & Commission', icon: UserCog, roles: [ADMIN, STYLIST] },
  ].filter((n) => n.roles.includes(user.role));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <Link to="/" className="flex items-center gap-2 px-6 py-6">
        <Scissors className="h-6 w-6 text-brass" />
        <span className="font-display text-2xl">Elegance</span>
      </Link>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-brand-600 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-xl bg-white/10 p-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brass text-sm font-bold text-ink">{initials(user.name)}</div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-white/60">{ROLE_LABEL[user.role]}</p>
          </div>
        </div>
        <button onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-2 text-sm hover:bg-white/20">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="fixed inset-y-0 w-64">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">{sidebar}</div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <span className="font-display text-xl text-ink">Elegance</span>
          <span className="w-6" />
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
