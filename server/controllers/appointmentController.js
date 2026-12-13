const Appointment = require('../models/Appointment');
const Client = require('../models/Client');
const Commission = require('../models/Commission');
const Inventory = require('../models/Inventory');
const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');
const { getAvailability, buildServiceLines } = require('../utils/slots');
const { APPOINTMENT_STATUS: S, ROLES } = require('../constants');

const POPULATE = [
  { path: 'client', select: 'name phone email' },
  { path: 'stylist', select: 'name' },
];

/** Throws an HTTP error with the given status. */
const fail = (res, message, code = 400) => {
  res.status(code);
  throw new Error(message);
};

/** GET /appointments/availability?date=YYYY-MM-DD&duration=60&stylist=<id> */
const availability = asyncHandler(async (req, res) => {
  const { date, duration = 60, stylist } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(res, 'date must be in YYYY-MM-DD format');
  const data = await getAvailability({ date, duration: Number(duration), stylistId: stylist });
  res.json({ success: true, availability: data });
});

/** GET /appointments?start=&end=&stylist=&status=  (stylists only ever see their own) */
const list = asyncHandler(async (req, res) => {
  const { start, end, stylist, status } = req.query;
  const filter = {};
  if (start || end) {
    filter.startTime = {};
    if (start) filter.startTime.$gte = new Date(start);
    if (end) filter.startTime.$lt = new Date(end);
  }
  if (req.user.role === ROLES.STYLIST) filter.stylist = req.user._id;
  else if (stylist) filter.stylist = stylist;
  if (status) filter.status = status;

  const appointments = await Appointment.find(filter).populate(POPULATE).sort('startTime').limit(1000);
  res.json({ success: true, appointments });
});

/** POST /appointments - book (admin / receptionist) */
const create = asyncHandler(async (req, res) => {
  const { client, stylist, services, startTime, notes, discount = 0, source = 'Walk-in' } = req.body;
  const lines = await buildServiceLines(res, services);
  const start = new Date(startTime);
  if (isNaN(start)) fail(res, 'Invalid start time');

  const end = new Date(start.getTime() + lines.reduce((a, l) => a + l.duration, 0) * 60000);
  if (await Appointment.hasConflict(stylist, start, end)) {
    fail(res, 'This stylist already has an appointment in that time slot', 409);
  }

  const appt = await Appointment.create({
    client, stylist, services: lines, startTime: start, notes, discount, source, bookedBy: req.user._id,
  });
  await appt.populate(POPULATE);
  res.status(201).json({ success: true, appointment: appt });
});

/** PATCH /appointments/:id/reschedule  { startTime, stylist? } */
const reschedule = asyncHandler(async (req, res) => {
  const appt = must(await Appointment.findById(req.params.id), res, 'Appointment');
  if ([S.COMPLETED, S.CANCELLED].includes(appt.status)) {
    fail(res, `Cannot reschedule a ${appt.status.toLowerCase()} appointment`);
  }
  const start = new Date(req.body.startTime);
  if (isNaN(start)) fail(res, 'Invalid start time');

  const stylist = req.body.stylist || appt.stylist;
  const end = new Date(start.getTime() + appt.totalDuration * 60000);
  if (await Appointment.hasConflict(stylist, start, end, appt._id)) {
    fail(res, 'This stylist already has an appointment in that time slot', 409);
  }

  appt.rescheduleHistory.push({ from: appt.startTime, to: start, changedBy: req.user._id });
  appt.stylist = stylist;
  appt.startTime = start;
  appt.endTime = end;
  appt.status = S.RESCHEDULED;
  await appt.save();
  await appt.populate(POPULATE);
  res.json({ success: true, appointment: appt });
});

/** Side-effects when an appointment is completed: client stats, commission, stock usage. */
const onCompleted = async (appt, userId) => {
  const net = Math.max(appt.totalAmount - appt.discount, 0);
  await Client.findByIdAndUpdate(appt.client, {
    $inc: { totalVisits: 1, totalSpent: net, loyaltyPoints: Math.floor(net / 100) },
    $set: { lastVisit: appt.startTime },
  });
  await Commission.createForAppointment(appt);

  // Deduct consumables defined on each service (silently skips if stock is insufficient)
  const services = await Service.find({ _id: { $in: appt.services.map((l) => l.service) } });
  for (const svc of services) {
    for (const c of svc.consumables || []) {
      const item = await Inventory.findById(c.item);
      if (!item || !c.quantity) continue;
      try {
        await item.adjustStock(-c.quantity, 'Service Usage', userId, appt._id);
      } catch (e) {
        console.warn(`Stock deduction skipped for ${item.name}: ${e.message}`);
      }
    }
  }
};

/** PATCH /appointments/:id/status  { status: 'Completed' | 'Cancelled', cancellationReason? } */
const updateStatus = asyncHandler(async (req, res) => {
  const { status, cancellationReason } = req.body;
  if (![S.COMPLETED, S.CANCELLED].includes(status)) {
    fail(res, 'Status must be Completed or Cancelled (use reschedule to move an appointment)');
  }
  const appt = must(await Appointment.findById(req.params.id), res, 'Appointment');

  if (req.user.role === ROLES.STYLIST) {
    if (String(appt.stylist) !== String(req.user._id)) fail(res, 'You can only update your own appointments', 403);
    if (status === S.CANCELLED) fail(res, 'Stylists cannot cancel appointments', 403);
  }
  if ([S.COMPLETED, S.CANCELLED].includes(appt.status)) {
    fail(res, `Appointment is already ${appt.status.toLowerCase()}`);
  }

  appt.status = status;
  if (status === S.CANCELLED) {
    appt.cancellationReason = cancellationReason;
    appt.cancelledAt = new Date();
  }
  await appt.save();
  if (status === S.COMPLETED) await onCompleted(appt, req.user._id);

  await appt.populate(POPULATE);
  res.json({ success: true, appointment: appt });
});

/** PATCH /appointments/:id/payment  { amount, method } - record a (partial) payment */
const recordPayment = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!(amount > 0)) fail(res, 'Amount must be greater than 0');
  const appt = must(await Appointment.findById(req.params.id), res, 'Appointment');
  if (appt.status === S.CANCELLED) fail(res, 'Cannot take payment for a cancelled appointment');

  const due = Math.max(appt.totalAmount - appt.discount, 0);
  appt.payment.amountPaid = Math.min(appt.payment.amountPaid + amount, due);
  appt.payment.method = req.body.method;
  appt.payment.paidAt = new Date();
  appt.payment.status = appt.payment.amountPaid >= due ? 'Paid' : 'Partial';
  await appt.save();
  await appt.populate(POPULATE);
  res.json({ success: true, appointment: appt });
});

module.exports = { availability, list, create, reschedule, updateStatus, recordPayment };
