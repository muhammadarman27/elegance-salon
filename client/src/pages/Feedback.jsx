import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Heart } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { Field, StarRating } from '../components/ui';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Outstanding'];

export default function Feedback() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', service: '', rating: 0, comment: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api.get('/public/services').then((r) => setServices(r.data.services)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return toast.error('Please select a star rating');
    setBusy(true);
    try {
      await api.post('/public/feedback', form);
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <Heart className="mx-auto h-14 w-14 fill-brand-500 text-brand-500" />
        <h1 className="mt-4 font-display text-4xl text-ink">Thank you!</h1>
        <p className="mt-2 text-gray-600">Your feedback helps us look after every client better.</p>
        <button className="btn-outline mt-6" onClick={() => { setSent(false); setForm({ name: '', email: '', service: '', rating: 0, comment: '' }); }}>Send another</button>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-5xl text-ink">How was your visit?</h1>
      <p className="mt-3 text-gray-600">Honest feedback, good or bad, is how a salon gets better.</p>

      <form onSubmit={submit} className="card mt-8 space-y-5">
        <div>
          <span className="label">Your rating</span>
          <div className="flex items-center gap-3">
            <StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} size={34} />
            <span className="text-sm font-semibold text-brand-700">{LABELS[form.rating]}</span>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input required className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Email (optional)"><input type="email" className="input" value={form.email} onChange={set('email')} /></Field>
        </div>
        <Field label="Service you had (optional)">
          <select className="input" value={form.service} onChange={set('service')}>
            <option value="">Select…</option>
            {services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Your comments">
          <textarea required rows={5} maxLength={1000} className="input" value={form.comment} onChange={set('comment')} placeholder="What did we do well? What could be better?" />
          <span className="mt-1 block text-right text-xs text-gray-400">{form.comment.length}/1000</span>
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Sending…' : 'Submit feedback'}</button>
      </form>
    </div>
  );
}
