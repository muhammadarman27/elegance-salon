const User = require('../models/User');
const Service = require('../models/Service');
const Appointment = require('../models/Appointment');
const { ROLES, APPOINTMENT_STATUS } = require('../constants');

const SLOT_STEP_MIN = 30; // granularity of bookable start times
const DEFAULT_HOURS = { startTime: '10:00', endTime: '19:00', isOff: false };

const pad = (n) => String(n).padStart(2, '0');
/** Date -> 'YYYY-MM-DD' in server-local time */
const localDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const atTime = (dateStr, hhmm) => new Date(`${dateStr}T${hhmm}:00`);

/**
 * Validates service ids and returns snapshot lines { service, name, price, duration }.
 * Throws a 400 through `res` when something is invalid.
 */
async function buildServiceLines(res, ids = []) {
  const unique = [...new Set((Array.isArray(ids) ? ids : []).map(String))];
  const found = await Service.find({ _id: { $in: unique }, isActive: true });
  if (!unique.length || found.length !== unique.length) {
    res.status(400);
    throw new Error('Please select valid service(s)');
  }
  return unique.map((id) => {
    const s = found.find((f) => String(f._id) === id);
    return { service: s._id, name: s.name, price: s.price, duration: s.duration };
  });
}

/**
 * Real-time availability.
 * For every active stylist (or one stylist), returns the free start times (ISO strings)
 * on `date` (YYYY-MM-DD) that can fit `duration` minutes, based on:
 *   - the stylist's working hours for that weekday (defaults to 10:00-19:00)
 *   - existing non-cancelled appointments
 *   - current time (past slots are removed)
 */
async function getAvailability({ date, duration, stylistId }) {
  const dayStart = atTime(date, '00:00');
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60000);
  const dow = dayStart.getDay();

  const filter = { role: ROLES.STYLIST, isActive: true };
  if (stylistId) filter._id = stylistId;
  const stylists = await User.find(filter).select('name workingHours');

  const busy = await Appointment.find({
    stylist: { $in: stylists.map((s) => s._id) },
    status: { $ne: APPOINTMENT_STATUS.CANCELLED },
    startTime: { $lt: dayEnd },
    endTime: { $gt: dayStart },
  }).select('stylist startTime endTime');

  const now = Date.now();
  return stylists.map((st) => {
    const hours = st.workingHours.find((w) => w.dayOfWeek === dow) || DEFAULT_HOURS;
    const result = { stylist: { _id: st._id, name: st.name }, slots: [] };
    if (hours.isOff) return result;

    const open = atTime(date, hours.startTime).getTime();
    const close = atTime(date, hours.endTime).getTime();
    const mine = busy.filter((b) => String(b.stylist) === String(st._id));

    for (let t = open; t + duration * 60000 <= close; t += SLOT_STEP_MIN * 60000) {
      const end = t + duration * 60000;
      if (t <= now) continue;
      if (mine.some((b) => b.startTime.getTime() < end && b.endTime.getTime() > t)) continue;
      result.slots.push(new Date(t).toISOString());
    }
    return result;
  });
}

module.exports = { getAvailability, buildServiceLines, localDateStr };
