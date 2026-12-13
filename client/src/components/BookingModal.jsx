import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { fmtDateTime, fmtTime, money, toDateStr } from '../utils/format';
import { Field, Modal, Spinner } from './ui';

/**
 * Public self-service booking:
 * pick services -> pick date -> see live free slots -> enter details -> confirmed.
 * The server auto-assigns a free stylist.
 */
export default function BookingModal({ open, onClose, services = [], initialServiceId = '', initialDate = '' }) {
  const [selected, setSelected] = useState([]);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  // Pre-fill from the hero quick-booking strip each time the modal opens
  useEffect(() => {
    if (open) {
      setSelected(initialServiceId ? [initialServiceId] : []);
      setDate(initialDate);
      setSlot('');
      setDone(null);
    }
  }, [open, initialServiceId, initialDate]);

  useEffect(() => {
    if (!selected.length || !date) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    setSlot('');
    api
      .get('/public/availability', { params: { date, services: selected.join(',') } })
      .then((r) => setSlots(r.data.slots))
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoadingSlots(false));
  }, [selected, date]);

  const chosen = services.filter((s) => selected.includes(s._id));
  const total = chosen.reduce((a, s) => a + s.price, 0);
  const toggle = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!slot) return toast.error('Please pick a time slot');
    setBusy(true);
    try {
      const { data } = await api.post('/public/book', { ...form, services: selected, startTime: slot });
      setDone(data.appointment);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={done ? 'Booking confirmed' : 'Book your visit'} size="lg">
      {done ? (
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <p className="mt-4 text-lg font-bold text-ink">You're all set, {form.name.split(' ')[0]}!</p>
          <p className="mt-1 text-gray-600">{fmtDateTime(done.startTime)} with {done.stylist}</p>
          <p className="text-sm text-gray-500">Estimated total {money(done.total)}, payable at the salon.</p>
          <button className="btn-primary mt-6" onClick={onClose}>Done</button>
        </div>
      ) : !services.length ? (
        <p className="py-8 text-center text-gray-500">Online booking is not available right now. Please call us to book.</p>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <span className="label">1. Choose services</span>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => (
                <button
                  type="button" key={s._id} onClick={() => toggle(s._id)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    selected.includes(s._id) ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-300 hover:border-brand-400'
                  }`}
                >
                  {s.name} <span className="opacity-70">· {money(s.price)}</span>
                </button>
              ))}
            </div>
          </div>

          <Field label="2. Pick a date">
            <input type="date" className="input sm:w-56" min={toDateStr(new Date())} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>

          {selected.length > 0 && date && (
            <div>
              <span className="label">3. Available times</span>
              {loadingSlots ? <Spinner /> : slots.length ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slots.map((s) => (
                    <button
                      type="button" key={s} onClick={() => setSlot(s)}
                      className={`rounded-lg border px-2 py-1.5 text-sm font-medium ${
                        slot === s ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 hover:border-brand-400'
                      }`}
                    >
                      {fmtTime(s)}
                    </button>
                  ))}
                </div>
              ) : <p className="text-sm text-red-500">No availability on this date. Please try another day.</p>}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Full name"><input required className="input" value={form.name} onChange={set('name')} /></Field>
            <Field label="Phone"><input required className="input" value={form.phone} onChange={set('phone')} placeholder="03XX-XXXXXXX" /></Field>
            <Field label="Email (optional)"><input type="email" className="input" value={form.email} onChange={set('email')} /></Field>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-sm text-gray-500">Estimated total: <b className="text-ink">{money(total)}</b></p>
            <button className="btn-primary" disabled={busy || !slot}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
