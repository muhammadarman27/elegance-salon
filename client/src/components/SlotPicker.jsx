import { useEffect, useState } from 'react';
import api from '../services/api';
import { fmtTime } from '../utils/format';
import { Spinner } from './ui';

/** Live availability grid for ONE stylist on ONE date (calls /appointments/availability). */
export default function SlotPicker({ stylist, date, duration, value, onChange }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stylist || !date || !duration) {
      setSlots([]);
      return;
    }
    setLoading(true);
    api
      .get('/appointments/availability', { params: { stylist, date, duration } })
      .then((r) => setSlots(r.data.availability[0]?.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [stylist, date, duration]);

  if (!stylist || !date || !duration)
    return <p className="text-sm text-gray-400">Choose a stylist, services and date to see free time slots.</p>;
  if (loading) return <Spinner />;
  if (!slots.length) return <p className="text-sm text-red-500">No free slots on this day for the selected stylist.</p>;

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((s) => (
        <button
          type="button"
          key={s}
          onClick={() => onChange(s)}
          className={`rounded-lg border px-2 py-1.5 text-sm font-medium transition ${
            value === s ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 bg-white hover:border-brand-400'
          }`}
        >
          {fmtTime(s)}
        </button>
      ))}
    </div>
  );
}
