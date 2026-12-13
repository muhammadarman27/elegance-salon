/** Endpoints used by the public website - no authentication required. */
const Service = require('../models/Service');
const Feedback = require('../models/Feedback');
const Client = require('../models/Client');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../utils/asyncHandler');
const { getAvailability, buildServiceLines, localDateStr } = require('../utils/slots');

const fail = (res, message, code = 400) => {
  res.status(code);
  throw new Error(message);
};

const listServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ isActive: true }).select('-consumables').sort('-isFeatured category name');
  res.json({ success: true, services });
});

const testimonials = asyncHandler(async (req, res) => {
  const items = await Feedback.find({ isApproved: true, rating: { $gte: 4 } }).sort('-createdAt').limit(6);
  res.json({ success: true, testimonials: items });
});

const submitFeedback = asyncHandler(async (req, res) => {
  const { name, email, rating, comment, service } = req.body;
  await Feedback.create({ name, email, rating, comment, service: service || undefined });
  res.status(201).json({ success: true, message: 'Thank you for your feedback!' });
});

/** GET /public/availability?date=YYYY-MM-DD&services=id1,id2 -> merged free start times across stylists */
const availability = asyncHandler(async (req, res) => {
  const { date, services = '' } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(res, 'date must be in YYYY-MM-DD format');
  const lines = await buildServiceLines(res, services.split(',').filter(Boolean));
  const duration = lines.reduce((a, l) => a + l.duration, 0);
  const data = await getAvailability({ date, duration });
  const merged = new Set();
  data.forEach((d) => d.slots.forEach((s) => merged.add(s)));
  res.json({ success: true, duration, slots: [...merged].sort() });
});

/** POST /public/book - guest booking; auto-assigns the first free stylist */
const book = asyncHandler(async (req, res) => {
  const { name, phone, email, services, startTime } = req.body;
  if (!name || !phone) fail(res, 'Name and phone are required');
  const start = new Date(startTime);
  if (isNaN(start)) fail(res, 'Invalid start time');

  const lines = await buildServiceLines(res, services);
  const duration = lines.reduce((a, l) => a + l.duration, 0);

  // Re-check availability server-side (never trust the client)
  const data = await getAvailability({ date: localDateStr(start), duration });
  const match = data.find((d) => d.slots.some((s) => new Date(s).getTime() === start.getTime()));
  if (!match) fail(res, 'Sorry, that time slot is no longer available. Please pick another.', 409);

  let client = await Client.findOne({ phone });
  if (!client) client = await Client.create({ name, phone, email });

  const appt = await Appointment.create({
    client: client._id, stylist: match.stylist._id, services: lines, startTime: start, source: 'Online',
  });
  res.status(201).json({
    success: true,
    appointment: { id: appt._id, startTime: appt.startTime, stylist: match.stylist.name, total: appt.totalAmount },
  });
});

module.exports = { listServices, testimonials, submitFeedback, availability, book };
