import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Empty, Field, Modal, PageHeader, PageLoader, StatusBadge } from '../components/ui';
import { ROLES } from '../utils/constants';
import { fmtDate, fmtDateTime, money, toDateStr } from '../utils/format';

const EMPTY = {
  name: '', phone: '', email: '', gender: '', dateOfBirth: '', address: '',
  preferredStylist: '', productNotes: '', allergies: '', generalNotes: '',
};

/** Flatten a client document into form state. */
const toForm = (c) => ({
  name: c.name || '', phone: c.phone || '', email: c.email || '', gender: c.gender || '',
  dateOfBirth: c.dateOfBirth ? toDateStr(c.dateOfBirth) : '', address: c.address || '',
  preferredStylist: c.preferences?.preferredStylist?._id || '',
  productNotes: c.preferences?.productNotes || '', allergies: c.preferences?.allergies || '',
  generalNotes: c.preferences?.generalNotes || '',
});

function ClientForm({ client, stylists, onClose, onSaved }) {
  const [form, setForm] = useState(client?._id ? toForm(client) : EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name, phone: form.phone, email: form.email, address: form.address,
      gender: form.gender || undefined, dateOfBirth: form.dateOfBirth || undefined,
      preferences: {
        preferredStylist: form.preferredStylist || null,
        productNotes: form.productNotes, allergies: form.allergies, generalNotes: form.generalNotes,
      },
    };
    try {
      if (client?._id) await api.put(`/clients/${client._id}`, payload);
      else await api.post('/clients', payload);
      toast.success(client?._id ? 'Client updated' : 'Client added');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={client?._id ? 'Edit client' : 'Add client'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input required className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Phone"><input required className="input" value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Email"><input type="email" className="input" value={form.email} onChange={set('email')} /></Field>
          <Field label="Gender">
            <select className="input" value={form.gender} onChange={set('gender')}>
              <option value="">—</option>
              {['Female', 'Male', 'Other', 'Prefer not to say'].map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Date of birth"><input type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></Field>
          <Field label="Address"><input className="input" value={form.address} onChange={set('address')} /></Field>
        </div>

        <div className="rounded-xl bg-brand-50/60 p-4">
          <p className="mb-3 text-sm font-bold text-brand-800">Preferences</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Preferred stylist">
              <select className="input" value={form.preferredStylist} onChange={set('preferredStylist')}>
                <option value="">No preference</option>
                {stylists.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Allergies / sensitivities"><input className="input" value={form.allergies} onChange={set('allergies')} placeholder="e.g. PPD in hair dye" /></Field>
            <Field label="Product / service notes" className="sm:col-span-2">
              <textarea rows={2} className="input" value={form.productNotes} onChange={set('productNotes')} placeholder="e.g. sulphate-free shampoo only, prefers ash tones" />
            </Field>
            <Field label="General notes" className="sm:col-span-2"><textarea rows={2} className="input" value={form.generalNotes} onChange={set('generalNotes')} /></Field>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save client'}</button>
        </div>
      </form>
    </Modal>
  );
}

function ClientProfile({ id, onClose }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get(`/clients/${id}`).then((r) => setData(r.data)).catch((e) => toast.error(getErrorMessage(e)));
  }, [id]);

  const c = data?.client;
  return (
    <Modal open onClose={onClose} title={c?.name || 'Client'} size="lg">
      {!data ? <PageLoader /> : (
        <div className="space-y-5">
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-500">Visits</p><p className="text-xl font-extrabold">{c.totalVisits}</p></div>
            <div className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-500">Total spent</p><p className="text-xl font-extrabold">{money(c.totalSpent)}</p></div>
            <div className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-500">Loyalty points</p><p className="text-xl font-extrabold">{c.loyaltyPoints}</p></div>
          </div>
          <div className="space-y-1 text-sm text-gray-600">
            <p>{c.phone} {c.email && `· ${c.email}`}</p>
            <p><b>Preferred stylist:</b> {c.preferences?.preferredStylist?.name || '—'}</p>
            <p><b>Allergies:</b> {c.preferences?.allergies || '—'}</p>
            <p><b>Product notes:</b> {c.preferences?.productNotes || '—'}</p>
            <p><b>Notes:</b> {c.preferences?.generalNotes || '—'}</p>
          </div>
          <div>
            <h3 className="mb-2 font-bold text-ink">Service history</h3>
            {!data.history.length ? <p className="text-sm text-gray-400">No appointments yet.</p> : (
              <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-100">
                <table className="w-full">
                  <tbody className="divide-y divide-gray-100">
                    {data.history.map((a) => (
                      <tr key={a._id}>
                        <td className="td whitespace-nowrap">{fmtDateTime(a.startTime)}</td>
                        <td className="td">{a.services.map((s) => s.name).join(', ')}<span className="block text-xs text-gray-400">{a.stylist?.name}</span></td>
                        <td className="td text-right">{money(a.totalAmount - a.discount)}</td>
                        <td className="td"><StatusBadge status={a.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Clients() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(ROLES.ADMIN);
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [stylists, setStylists] = useState([]);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, client = edit
  const [viewing, setViewing] = useState(null);

  const load = useCallback(async (term) => {
    try {
      const { data } = await api.get('/clients', { params: { q: term || undefined } });
      setClients(data.clients);
      setTotal(data.total);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 300); // debounce the search box
    return () => clearTimeout(t);
  }, [q, load]);

  useEffect(() => {
    api.get('/staff', { params: { role: 'stylist' } }).then((r) => setStylists(r.data.staff)).catch(() => {});
  }, []);

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/clients/${c._id}`);
      toast.success('Client deleted');
      load(q);
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Clients" subtitle={`${total} client${total === 1 ? '' : 's'} in your database`}>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input className="input w-64 pl-9" placeholder="Search name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add client</button>
      </PageHeader>

      <div className="card overflow-hidden p-0">
        {loading ? <PageLoader /> : !clients.length ? (
          <Empty icon={Users} title="No clients found" text={q ? 'Try a different search.' : 'Add your first client to get started.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-gray-100 bg-gray-50/70">
                <tr>{['Client', 'Contact', 'Preferred stylist', 'Visits', 'Spent', 'Last visit', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clients.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50/60">
                    <td className="td font-semibold text-ink">{c.name}{c.preferences?.allergies && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">ALLERGY</span>}</td>
                    <td className="td text-gray-600">{c.phone}<span className="block text-xs text-gray-400">{c.email}</span></td>
                    <td className="td text-gray-600">{c.preferences?.preferredStylist?.name || '—'}</td>
                    <td className="td">{c.totalVisits}</td>
                    <td className="td">{money(c.totalSpent)}</td>
                    <td className="td text-gray-500">{fmtDate(c.lastVisit)}</td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" title="View profile" onClick={() => setViewing(c._id)}><Eye className="h-4 w-4" /></button>
                        <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" title="Edit" onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></button>
                        {isAdmin && <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" title="Delete" onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && <ClientForm client={editing} stylists={stylists} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(q); }} />}
      {viewing && <ClientProfile id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
