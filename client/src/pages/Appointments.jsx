import { useCallback, useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import toast from 'react-hot-toast';
import { Ban, CalendarClock, CheckCircle2, Plus, Printer, Wallet } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import SlotPicker from '../components/SlotPicker';
import { Field, Modal, PageHeader, StatusBadge } from '../components/ui';
import { PAYMENT_METHODS, ROLES, STATUS_COLORS } from '../utils/constants';
import { fmtDate, fmtDateTime, fmtTime, money, toDateStr } from '../utils/format';

/* ------------------------------------------------------------------ */
/*  New appointment                                                    */
/* ------------------------------------------------------------------ */
function NewAppointmentModal({ initialDate, stylists, onClose, onCreated }) {
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [newClient, setNewClient] = useState(false);
  const [form, setForm] = useState({
    client: '', name: '', phone: '', stylist: '', serviceIds: [],
    date: toDateStr(initialDate || new Date()), startTime: '', discount: 0, notes: '', source: 'Walk-in',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/clients', { params: { limit: 500 } }).then((r) => setClients(r.data.clients)).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.services)).catch(() => {});
  }, []);

  // Changing stylist or date invalidates the chosen slot
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value, ...(k === 'stylist' || k === 'date' ? { startTime: '' } : {}) });
  const chosen = services.filter((s) => form.serviceIds.includes(s._id));
  const duration = chosen.reduce((a, s) => a + s.duration, 0);
  const total = chosen.reduce((a, s) => a + s.price, 0);
  const toggle = (id) =>
    setForm({ ...form, startTime: '', serviceIds: form.serviceIds.includes(id) ? form.serviceIds.filter((x) => x !== id) : [...form.serviceIds, id] });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.startTime) return toast.error('Please pick a time slot');
    setBusy(true);
    try {
      let clientId = form.client;
      if (newClient) {
        const { data } = await api.post('/clients', { name: form.name, phone: form.phone });
        clientId = data.client._id;
      }
      if (!clientId) throw new Error('Please select a client');
      await api.post('/appointments', {
        client: clientId, stylist: form.stylist, services: form.serviceIds,
        startTime: form.startTime, discount: Number(form.discount) || 0, notes: form.notes, source: form.source,
      });
      toast.success('Appointment booked');
      onCreated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="New appointment" size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="label !mb-0">Client</span>
            <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => setNewClient(!newClient)}>
              {newClient ? 'Choose existing' : '+ New client'}
            </button>
          </div>
          {newClient ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <input required className="input" placeholder="Full name" value={form.name} onChange={set('name')} />
              <input required className="input" placeholder="Phone" value={form.phone} onChange={set('phone')} />
            </div>
          ) : (
            <select required className="input" value={form.client} onChange={set('client')}>
              <option value="">Select client…</option>
              {clients.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}
            </select>
          )}
        </div>

        <div>
          <span className="label">Services</span>
          <div className="flex flex-wrap gap-2">
            {services.map((s) => (
              <button type="button" key={s._id} onClick={() => toggle(s._id)}
                className={`rounded-full border px-3 py-1 text-sm ${form.serviceIds.includes(s._id) ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-300 hover:border-brand-400'}`}>
                {s.name} <span className="opacity-70">· {s.duration}m</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Stylist">
            <select required className="input" value={form.stylist} onChange={set('stylist')}>
              <option value="">Select stylist…</option>
              {stylists.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" required className="input" value={form.date} onChange={set('date')} /></Field>
        </div>

        <div>
          <span className="label">Available time slots</span>
          <SlotPicker stylist={form.stylist} date={form.date} duration={duration} value={form.startTime} onChange={(s) => setForm({ ...form, startTime: s })} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Source">
            <select className="input" value={form.source} onChange={set('source')}>{['Walk-in', 'Phone', 'Online'].map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
          <Field label="Discount (Rs.)"><input type="number" min="0" className="input" value={form.discount} onChange={set('discount')} /></Field>
          <Field label="Notes"><input className="input" value={form.notes} onChange={set('notes')} /></Field>
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">{duration} min · Total <b className="text-ink">{money(Math.max(total - (Number(form.discount) || 0), 0))}</b></p>
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={busy}>{busy ? 'Booking…' : 'Book appointment'}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Receipt (printable)                                                */
/* ------------------------------------------------------------------ */
function Receipt({ appt }) {
  const net = Math.max(appt.totalAmount - appt.discount, 0);
  return (
    <div>
      <div className="print-area rounded-xl border border-gray-200 bg-white p-6">
        <div className="text-center">
          <p className="font-display text-3xl text-ink">Elegance Salon</p>
          <p className="text-xs text-gray-500">12 Clifton Block 5, Karachi · +92 21 3555 0100</p>
        </div>
        <div className="my-4 flex justify-between border-y border-dashed border-gray-300 py-3 text-sm">
          <div><p className="text-gray-500">Receipt</p><p className="font-bold">#{String(appt._id).slice(-6).toUpperCase()}</p></div>
          <div className="text-right"><p className="text-gray-500">Date</p><p className="font-bold">{fmtDate(appt.startTime)}</p></div>
        </div>
        <p className="text-sm"><b>Client:</b> {appt.client?.name} · {appt.client?.phone}</p>
        <p className="text-sm"><b>Stylist:</b> {appt.stylist?.name}</p>
        <table className="mt-4 w-full text-sm">
          <tbody>
            {appt.services.map((s) => (
              <tr key={s.service}><td className="py-1">{s.name}</td><td className="py-1 text-right">{money(s.price)}</td></tr>
            ))}
            <tr className="border-t border-gray-200"><td className="pt-2 text-gray-500">Subtotal</td><td className="pt-2 text-right">{money(appt.totalAmount)}</td></tr>
            {appt.discount > 0 && <tr><td className="text-gray-500">Discount</td><td className="text-right">- {money(appt.discount)}</td></tr>}
            <tr className="font-bold"><td className="pt-1">Total</td><td className="pt-1 text-right">{money(net)}</td></tr>
            <tr><td className="text-gray-500">Paid {appt.payment?.method && `(${appt.payment.method})`}</td><td className="text-right">{money(appt.payment?.amountPaid)}</td></tr>
            <tr className="font-bold"><td>Balance</td><td className="text-right">{money(net - (appt.payment?.amountPaid || 0))}</td></tr>
          </tbody>
        </table>
        <p className="mt-6 text-center text-xs text-gray-400">Thank you for visiting Elegance Salon!</p>
      </div>
      <button className="btn-primary no-print mt-4 w-full" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print receipt</button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Appointment detail + workflows                                     */
/* ------------------------------------------------------------------ */
function DetailModal({ appt, stylists, canManage, isOwnStylist, onClose, onUpdated }) {
  const [mode, setMode] = useState('view'); // view | reschedule | cancel | pay | receipt
  const [busy, setBusy] = useState(false);
  const [resched, setResched] = useState({ stylist: appt.stylist?._id, date: toDateStr(appt.startTime), startTime: '' });
  const [reason, setReason] = useState('');
  const due = Math.max(appt.totalAmount - appt.discount, 0);
  const balance = due - (appt.payment?.amountPaid || 0);
  const [pay, setPay] = useState({ amount: balance, method: 'Cash' });

  const closed = ['Completed', 'Cancelled'].includes(appt.status);

  const run = async (request, okMsg) => {
    setBusy(true);
    try {
      const { data } = await request();
      toast.success(okMsg);
      onUpdated(data.appointment);
      setMode('view');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Appointment" size="md">
      {mode === 'receipt' ? <Receipt appt={appt} /> : (
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-bold text-ink">{appt.client?.name}</p>
              <p className="text-sm text-gray-500">{appt.client?.phone}</p>
            </div>
            <StatusBadge status={appt.status} />
          </div>

          <div className="space-y-1 rounded-xl bg-gray-50 p-4 text-sm">
            <p><b>When:</b> {fmtDateTime(appt.startTime)} – {fmtTime(appt.endTime)}</p>
            <p><b>Stylist:</b> {appt.stylist?.name}</p>
            <p><b>Services:</b> {appt.services.map((s) => s.name).join(', ')}</p>
            <p><b>Total:</b> {money(due)} {appt.discount > 0 && <span className="text-gray-400">(after {money(appt.discount)} discount)</span>}</p>
            <p><b>Payment:</b> {appt.payment?.status} · paid {money(appt.payment?.amountPaid)}</p>
            {appt.notes && <p><b>Notes:</b> {appt.notes}</p>}
            {appt.cancellationReason && <p className="text-red-600"><b>Cancelled:</b> {appt.cancellationReason}</p>}
            {appt.rescheduleHistory?.length > 0 && <p className="text-xs text-gray-400">Rescheduled {appt.rescheduleHistory.length}× (previously {fmtDateTime(appt.rescheduleHistory.at(-1).from)})</p>}
          </div>

          {mode === 'view' && (
            <div className="flex flex-wrap gap-2">
              {!closed && (isOwnStylist || canManage) && (
                <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" disabled={busy}
                  onClick={() => run(() => api.patch(`/appointments/${appt._id}/status`, { status: 'Completed' }), 'Marked as completed')}>
                  <CheckCircle2 className="h-4 w-4" /> Complete
                </button>
              )}
              {!closed && canManage && <button className="btn-outline" onClick={() => setMode('reschedule')}><CalendarClock className="h-4 w-4" /> Reschedule</button>}
              {!closed && canManage && <button className="btn-outline text-red-600" onClick={() => setMode('cancel')}><Ban className="h-4 w-4" /> Cancel</button>}
              {canManage && appt.status !== 'Cancelled' && balance > 0 && <button className="btn-outline" onClick={() => { setPay({ amount: balance, method: 'Cash' }); setMode('pay'); }}><Wallet className="h-4 w-4" /> Take payment</button>}
              {appt.status !== 'Cancelled' && <button className="btn-outline" onClick={() => setMode('receipt')}><Printer className="h-4 w-4" /> Receipt</button>}
            </div>
          )}

          {mode === 'reschedule' && (
            <div className="space-y-3 rounded-xl border border-gray-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Stylist">
                  <select className="input" value={resched.stylist} onChange={(e) => setResched({ ...resched, stylist: e.target.value, startTime: '' })}>
                    {stylists.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                  </select>
                </Field>
                <Field label="New date"><input type="date" className="input" value={resched.date} onChange={(e) => setResched({ ...resched, date: e.target.value, startTime: '' })} /></Field>
              </div>
              <SlotPicker stylist={resched.stylist} date={resched.date} duration={appt.totalDuration} value={resched.startTime} onChange={(s) => setResched({ ...resched, startTime: s })} />
              <div className="flex justify-end gap-2">
                <button className="btn-outline" onClick={() => setMode('view')}>Back</button>
                <button className="btn-primary" disabled={!resched.startTime || busy}
                  onClick={() => run(() => api.patch(`/appointments/${appt._id}/reschedule`, { startTime: resched.startTime, stylist: resched.stylist }), 'Appointment rescheduled')}>
                  Confirm new time
                </button>
              </div>
            </div>
          )}

          {mode === 'cancel' && (
            <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4">
              <Field label="Reason for cancellation"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Client requested" /></Field>
              <div className="flex justify-end gap-2">
                <button className="btn-outline" onClick={() => setMode('view')}>Back</button>
                <button className="btn-danger" disabled={busy}
                  onClick={() => run(() => api.patch(`/appointments/${appt._id}/status`, { status: 'Cancelled', cancellationReason: reason }), 'Appointment cancelled')}>
                  Cancel appointment
                </button>
              </div>
            </div>
          )}

          {mode === 'pay' && (
            <div className="space-y-3 rounded-xl border border-gray-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={`Amount (balance ${money(balance)})`}><input type="number" min="1" max={balance} className="input" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                <Field label="Method"><select className="input" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn-outline" onClick={() => setMode('view')}>Back</button>
                <button className="btn-primary" disabled={busy} onClick={() => run(() => api.patch(`/appointments/${appt._id}/payment`, pay), 'Payment recorded')}>Record payment</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function Appointments() {
  const { user, hasRole } = useAuth();
  const canManage = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST);

  const [range, setRange] = useState(null);
  const [appts, setAppts] = useState([]);
  const [stylists, setStylists] = useState([]);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [newDate, setNewDate] = useState(undefined); // undefined = closed

  const load = useCallback(async () => {
    if (!range) return;
    try {
      const { data } = await api.get('/appointments', { params: { ...range, stylist: filter || undefined } });
      setAppts(data.appointments);
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }, [range, filter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (canManage) api.get('/staff', { params: { role: 'stylist' } }).then((r) => setStylists(r.data.staff.filter((s) => s.isActive))).catch(() => {});
  }, [canManage]);

  const events = useMemo(
    () => appts.map((a) => ({
      id: a._id,
      title: `${a.client?.name || 'Client'} · ${a.services.map((s) => s.name).join(', ')}`,
      start: a.startTime,
      end: a.endTime,
      backgroundColor: STATUS_COLORS[a.status],
      borderColor: STATUS_COLORS[a.status],
      classNames: a.status === 'Cancelled' ? ['is-cancelled'] : [],
      extendedProps: { appt: a },
    })),
    [appts]
  );

  const onUpdated = (a) => {
    setAppts((p) => p.map((x) => (x._id === a._id ? a : x)));
    setSelected(a);
  };

  return (
    <>
      <PageHeader title="Appointments" subtitle={canManage ? 'Click a slot to book, or an appointment to manage it.' : 'Your schedule. Click an appointment for details.'}>
        {canManage && (
          <select className="input w-44" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by stylist">
            <option value="">All stylists</option>
            {stylists.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        )}
        {canManage && <button className="btn-primary" onClick={() => setNewDate(new Date())}><Plus className="h-4 w-4" /> New appointment</button>}
      </PageHeader>

      <div className="mb-3 flex flex-wrap gap-4 text-xs text-gray-600">
        {Object.entries(STATUS_COLORS).map(([s, c]) => (
          <span key={s} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded" style={{ background: c }} /> {s}</span>
        ))}
      </div>

      <div className="card p-3 sm:p-5">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' }}
          buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day', list: 'List' }}
          height="auto"
          allDaySlot={false}
          nowIndicator
          slotMinTime="08:00:00"
          slotMaxTime="22:00:00"
          events={events}
          datesSet={(arg) => setRange({ start: arg.start.toISOString(), end: arg.end.toISOString() })}
          eventClick={(info) => setSelected(info.event.extendedProps.appt)}
          dateClick={canManage ? (info) => setNewDate(info.date) : undefined}
        />
      </div>

      {newDate !== undefined && (
        <NewAppointmentModal initialDate={newDate} stylists={stylists} onClose={() => setNewDate(undefined)} onCreated={() => { setNewDate(undefined); load(); }} />
      )}
      {selected && (
        <DetailModal
          key={selected._id + selected.status + selected.startTime}
          appt={selected}
          stylists={stylists}
          canManage={canManage}
          isOwnStylist={selected.stylist?._id === user._id}
          onClose={() => setSelected(null)}
          onUpdated={onUpdated}
        />
      )}
    </>
  );
}
