import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertTriangle, CalendarCheck, Check, Package, Users, Wallet, Eye, EyeOff } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Empty, PageHeader, PageLoader, StarRating, StatCard, StatusBadge } from '../components/ui';
import { ROLES } from '../utils/constants';
import { fmtTime, money } from '../utils/format';

const C = { brand: '#9a3374', brass: '#b8924a', teal: '#0f766e', plum: '#66244e' };

function ChartCard({ title, children, className = '' }) {
  return (
    <div className={`card ${className}`}>
      <h3 className="mb-4 font-bold text-ink">{title}</h3>
      <div className="h-64">{children}</div>
    </div>
  );
}
const NoData = () => <div className="flex h-full items-center justify-center text-sm text-gray-400">No data for this period yet</div>;

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const isStylist = user.role === ROLES.STYLIST;
  const isAdmin = hasRole(ROLES.ADMIN);

  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [overview, setOverview] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [today, setToday] = useState([]);
  const [feedback, setFeedback] = useState([]);

  // Today's schedule (stylists only see their own - enforced by the API)
  useEffect(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 24 * 60 * 60000);
    api.get('/appointments', { params: { start: start.toISOString(), end: end.toISOString() } })
      .then((r) => setToday(r.data.appointments.filter((a) => a.status !== 'Cancelled')))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isStylist) return;
    api.get('/reports/summary').then((r) => setSummary(r.data.summary)).catch((e) => toast.error(getErrorMessage(e)));
    api.get('/inventory', { params: { low: true } }).then((r) => setLowStock(r.data.items)).catch(() => {});
    if (isAdmin) api.get('/feedback').then((r) => setFeedback(r.data.feedback.slice(0, 5))).catch(() => {});
  }, [isStylist, isAdmin]);

  useEffect(() => {
    if (isStylist) return;
    api.get('/reports/overview', { params: { days } }).then((r) => setOverview(r.data)).catch(() => {});
  }, [days, isStylist]);

  const moderate = async (fb) => {
    try {
      const { data } = await api.patch(`/feedback/${fb._id}`, { isApproved: !fb.isApproved });
      setFeedback((p) => p.map((f) => (f._id === fb._id ? data.feedback : f)));
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const schedule = (
    <div className="card">
      <h3 className="mb-3 font-bold text-ink">Today's schedule</h3>
      {!today.length ? <Empty icon={CalendarCheck} title="Nothing scheduled today" /> : (
        <ul className="divide-y divide-gray-100">
          {today.map((a) => (
            <li key={a._id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{fmtTime(a.startTime)} · {a.client?.name}</p>
                <p className="truncate text-xs text-gray-500">{a.services.map((s) => s.name).join(', ')} · {a.stylist?.name}</p>
              </div>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  // ---------- Stylist view ----------
  if (isStylist)
    return (
      <>
        <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Here is your day at a glance." />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">{schedule}</div>
          <StatCard icon={CalendarCheck} label="Appointments today" value={today.length} />
        </div>
      </>
    );

  if (!summary || !overview) return <PageLoader />;

  // Peak hours: fixed 8am-9pm axis so gaps are visible
  const peak = Array.from({ length: 14 }, (_, i) => {
    const h = i + 8;
    return { label: `${h > 12 ? h - 12 : h}${h >= 12 ? 'p' : 'a'}`, count: overview.peakHours.find((p) => p.hour === h)?.count || 0 };
  });
  const rangeBtn = (d) => (
    <button key={d} onClick={() => setDays(d)} className={`btn btn-sm ${days === d ? 'bg-brand-600 text-white' : 'btn-outline'}`}>{d} days</button>
  );

  return (
    <>
      <PageHeader title="Dashboard" subtitle="How the salon is performing.">{[7, 30, 90].map(rangeBtn)}</PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarCheck} label="Appointments today" value={summary.todayAppointments} />
        <StatCard icon={Wallet} label="Revenue this month" value={money(summary.monthRevenue)} tone="green" />
        <StatCard icon={Users} label="Total clients" value={summary.totalClients} tone="gold" />
        <StatCard icon={Package} label="Low-stock items" value={summary.lowStockCount} tone={summary.lowStockCount ? 'red' : 'green'} hint={`Pending commission ${money(summary.pendingCommission)}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="Revenue" className="lg:col-span-2">
          <ResponsiveContainer>
            <AreaChart data={overview.revenueByDay}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.brand} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={C.brand} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
              <Tooltip formatter={(v) => money(v)} />
              <Area type="monotone" dataKey="revenue" stroke={C.brand} strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 font-bold text-ink"><AlertTriangle className="h-5 w-5 text-red-500" /> Low-stock alerts</h3>
          {!lowStock.length ? <Empty icon={Check} title="All stocked up" /> : (
            <ul className="divide-y divide-gray-100">
              {lowStock.slice(0, 6).map((i) => (
                <li key={i._id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate pr-2 font-medium text-ink">{i.name}</span>
                  <Badge tone="red">{i.quantity} left</Badge>
                </li>
              ))}
            </ul>
          )}
          <Link to="/inventory" className="mt-3 block text-sm font-semibold text-brand-700 hover:underline">Manage inventory</Link>
        </div>

        <ChartCard title="Popular services">
          {overview.popularServices.length ? (
            <ResponsiveContainer>
              <BarChart data={overview.popularServices} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Bookings" fill={C.brand} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <NoData />}
        </ChartCard>

        <ChartCard title="Peak booking hours">
          <ResponsiveContainer>
            <BarChart data={peak}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" name="Appointments" fill={C.brass} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Stylist performance (revenue)">
          {overview.stylistPerformance.length ? (
            <ResponsiveContainer>
              <BarChart data={overview.stylistPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip formatter={(v, n) => (n === 'Revenue' ? money(v) : v)} />
                <Bar dataKey="revenue" name="Revenue" fill={C.teal} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <NoData />}
        </ChartCard>

        <ChartCard title="Inventory usage" className="lg:col-span-2">
          {overview.inventoryUsage.length ? (
            <ResponsiveContainer>
              <BarChart data={overview.inventoryUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="used" name="Units used" fill={C.plum} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <NoData />}
        </ChartCard>

        {schedule}

        {isAdmin && (
          <div className="card lg:col-span-2">
            <h3 className="mb-3 font-bold text-ink">Latest feedback <span className="text-xs font-normal text-gray-400">(approved ones appear as website testimonials)</span></h3>
            {!feedback.length ? <Empty title="No feedback yet" /> : (
              <ul className="divide-y divide-gray-100">
                {feedback.map((f) => (
                  <li key={f._id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><span className="text-sm font-semibold text-ink">{f.name}</span><StarRating value={f.rating} size={14} /></div>
                      <p className="mt-0.5 text-sm text-gray-600">{f.comment}</p>
                    </div>
                    <button onClick={() => moderate(f)} className="btn-outline btn-sm shrink-0" title={f.isApproved ? 'Hide from website' : 'Show on website'}>
                      {f.isApproved ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Publish</>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </>
  );
}
