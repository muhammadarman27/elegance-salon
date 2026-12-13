import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Calculator, Pencil, Plus, UserCog } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Empty, Field, Modal, PageHeader, PageLoader, StatCard } from '../components/ui';
import { DAYS, ROLES, ROLE_LABEL } from '../utils/constants';
import { fmtDate, initials, money, toMonthStr } from '../utils/format';

const defaultHours = () => DAYS.map((_, d) => ({ dayOfWeek: d, startTime: '10:00', endTime: '19:00', isOff: d === 0 }));

/** Normalises a user's saved hours into a full 7-day editable array. */
const fullWeek = (saved = []) => defaultHours().map((d) => saved.find((s) => s.dayOfWeek === d.dayOfWeek) || d);

function StaffForm({ person, onClose, onSaved }) {
  const editing = !!person?._id;
  const [form, setForm] = useState({
    name: person?.name || '', email: person?.email || '', password: '', phone: person?.phone || '',
    role: person?.role || ROLES.STYLIST, commissionRate: person?.commissionRate ?? 15, isActive: person?.isActive ?? true,
    workingHours: fullWeek(person?.workingHours),
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setDay = (i, patch) => setForm({ ...form, workingHours: form.workingHours.map((d, x) => (x === i ? { ...d, ...patch } : d)) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name, phone: form.phone, role: form.role, commissionRate: Number(form.commissionRate),
      workingHours: form.workingHours, isActive: form.isActive,
    };
    try {
      if (editing) await api.put(`/staff/${person._id}`, { ...payload, ...(form.password ? { password: form.password } : {}) });
      else await api.post('/auth/register', { ...payload, email: form.email, password: form.password });
      toast.success(editing ? 'Staff updated' : 'Staff member created');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit staff member' : 'Add staff member'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input required className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Email"><input type="email" required disabled={editing} className="input disabled:bg-gray-100" value={form.email} onChange={set('email')} /></Field>
          <Field label={editing ? 'New password (leave blank to keep)' : 'Password (min 8 chars)'}>
            <input type="password" minLength={8} required={!editing} className="input" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
          <Field label="Phone"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Role">
            <select className="input" value={form.role} onChange={set('role')}>{Object.values(ROLES).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
          </Field>
          <Field label="Commission rate (%)"><input type="number" min="0" max="100" step="0.5" className="input" value={form.commissionRate} onChange={set('commissionRate')} /></Field>
        </div>

        <div className="rounded-xl bg-gray-50 p-4">
          <p className="mb-3 text-sm font-bold text-ink">Weekly working hours (shift schedule)</p>
          <div className="space-y-2">
            {form.workingHours.map((d, i) => (
              <div key={d.dayOfWeek} className="grid grid-cols-[110px_auto_1fr_1fr] items-center gap-3 text-sm">
                <span className="font-medium">{DAYS[d.dayOfWeek]}</span>
                <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={!d.isOff} onChange={(e) => setDay(i, { isOff: !e.target.checked })} /> Works</label>
                <input type="time" disabled={d.isOff} className="input disabled:opacity-40" value={d.startTime} onChange={(e) => setDay(i, { startTime: e.target.value })} />
                <input type="time" disabled={d.isOff} className="input disabled:opacity-40" value={d.endTime} onChange={(e) => setDay(i, { endTime: e.target.value })} />
              </div>
            ))}
          </div>
        </div>

        {editing && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Account active (uncheck to block login and bookings)</label>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Quick "what will this service earn?" calculator for a chosen stylist. */
function CommissionCalculator({ stylists }) {
  const [id, setId] = useState('');
  const [amount, setAmount] = useState('');
  const rate = stylists.find((s) => s._id === id)?.commissionRate ?? 0;
  const earn = ((Number(amount) || 0) * rate) / 100;
  return (
    <div className="card">
      <h3 className="mb-3 flex items-center gap-2 font-bold text-ink"><Calculator className="h-5 w-5 text-brand-600" /> Commission calculator</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Stylist"><select className="input" value={id} onChange={(e) => setId(e.target.value)}><option value="">Select…</option>{stylists.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.commissionRate}%)</option>)}</select></Field>
        <Field label="Bill amount (Rs.)"><input type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      </div>
      <div className="mt-4 rounded-xl bg-brand-50 p-4 text-center">
        <p className="text-xs text-brand-700">Commission at {rate}%</p>
        <p className="text-3xl font-extrabold text-brand-800">{money(earn)}</p>
      </div>
    </div>
  );
}

export default function Staff() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole(ROLES.ADMIN);
  const [staff, setStaff] = useState([]);
  const [period, setPeriod] = useState(toMonthStr());
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStaff = useCallback(() => {
    if (!isAdmin) return setLoading(false);
    api.get('/staff').then((r) => setStaff(r.data.staff)).catch((e) => toast.error(getErrorMessage(e))).finally(() => setLoading(false));
  }, [isAdmin]);

  const loadCommissions = useCallback(() => {
    api.get('/staff/commissions/summary', { params: { period } }).then((r) => setSummary(r.data.summary)).catch((e) => toast.error(getErrorMessage(e)));
    api.get('/staff/commissions', { params: { period } }).then((r) => setRecords(r.data.commissions)).catch(() => {});
  }, [period]);

  useEffect(() => { loadStaff(); }, [loadStaff]);
  useEffect(() => { loadCommissions(); }, [loadCommissions]);

  const markPaid = async (row) => {
    if (!window.confirm(`Mark ${money(row.pending)} as paid to ${row.stylist.name}?`)) return;
    try {
      await api.patch('/staff/commissions/pay', { stylist: row.stylist._id, period });
      toast.success('Commission marked as paid');
      loadCommissions();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const stylists = staff.filter((s) => s.role === ROLES.STYLIST && s.isActive);
  const totals = (summary || []).reduce((a, r) => ({ total: a.total + r.total, pending: a.pending + r.pending }), { total: 0, pending: 0 });

  const monthPicker = <input type="month" className="input w-44" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period" />;

  return (
    <>
      <PageHeader title={isAdmin ? 'Staff & Commission' : 'My Earnings'} subtitle={isAdmin ? 'Profiles, shift schedules and payouts.' : `Commission earned by ${user.name}.`}>
        {monthPicker}
        {isAdmin && <button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add staff</button>}
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard icon={UserCog} label="Commission earned" value={money(totals.total)} tone="green" />
        <StatCard icon={UserCog} label="Pending payout" value={money(totals.pending)} tone="gold" />
      </div>

      {isAdmin && (loading ? <PageLoader /> : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {staff.map((p) => (
            <div key={p._id} className={`card ${p.isActive ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">{initials(p.name)}</div>
                  <div><p className="font-bold text-ink">{p.name}</p><p className="text-xs text-gray-500">{p.email}</p></div>
                </div>
                <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" onClick={() => setEditing(p)} title="Edit"><Pencil className="h-4 w-4" /></button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={p.role === ROLES.ADMIN ? 'red' : p.role === ROLES.STYLIST ? 'brand' : 'gold'}>{ROLE_LABEL[p.role]}</Badge>
                {p.role === ROLES.STYLIST && <Badge tone="green">{p.commissionRate}% commission</Badge>}
                {!p.isActive && <Badge tone="red">Inactive</Badge>}
              </div>
              {p.role === ROLES.STYLIST && (
                <ul className="mt-3 space-y-0.5 text-xs text-gray-600">
                  {fullWeek(p.workingHours).map((d) => (
                    <li key={d.dayOfWeek} className="flex justify-between"><span>{DAYS[d.dayOfWeek].slice(0, 3)}</span><span className={d.isOff ? 'text-gray-300' : ''}>{d.isOff ? 'Off' : `${d.startTime} – ${d.endTime}`}</span></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      ))}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden p-0 lg:col-span-2">
          <h3 className="border-b border-gray-100 p-4 font-bold text-ink">Commission summary · {period}</h3>
          {!summary ? <PageLoader /> : !summary.length ? <Empty title="No commission this period" text="Commission is created automatically when an appointment is marked Completed." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead className="bg-gray-50/70"><tr>{['Stylist', 'Services', 'Revenue', 'Rate', 'Earned', 'Pending', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {summary.map((r) => (
                    <tr key={r.stylist._id}>
                      <td className="td font-semibold text-ink">{r.stylist.name}</td>
                      <td className="td">{r.count}</td>
                      <td className="td">{money(r.revenue)}</td>
                      <td className="td">{r.stylist.commissionRate}%</td>
                      <td className="td font-semibold">{money(r.total)}</td>
                      <td className="td">{r.pending > 0 ? <Badge tone="gold">{money(r.pending)}</Badge> : <Badge tone="green">Paid</Badge>}</td>
                      <td className="td text-right">{isAdmin && r.pending > 0 && <button className="btn-primary btn-sm" onClick={() => markPaid(r)}>Mark paid</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {isAdmin && <CommissionCalculator stylists={stylists} />}
      </div>

      {records.length > 0 && (
        <div className="card mt-6 overflow-hidden p-0">
          <h3 className="border-b border-gray-100 p-4 font-bold text-ink">Commission details</h3>
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[640px]">
              <thead className="sticky top-0 bg-gray-50"><tr>{['Date', 'Stylist', 'Client', 'Services', 'Base', 'Commission', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((c) => (
                  <tr key={c._id}>
                    <td className="td whitespace-nowrap">{fmtDate(c.appointment?.startTime)}</td>
                    <td className="td">{c.stylist?.name}</td>
                    <td className="td">{c.appointment?.client?.name}</td>
                    <td className="td text-gray-600">{c.appointment?.services?.map((s) => s.name).join(', ')}</td>
                    <td className="td">{money(c.baseAmount)}</td>
                    <td className="td font-semibold">{money(c.amount)} <span className="text-xs font-normal text-gray-400">@{c.rate}%</span></td>
                    <td className="td"><Badge tone={c.status === 'Paid' ? 'green' : 'gold'}>{c.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && <StaffForm person={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadStaff(); }} />}
    </>
  );
}
