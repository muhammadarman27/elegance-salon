const mongoose = require('mongoose');
const User = require('../models/User');
const Commission = require('../models/Commission');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');
const { ROLES } = require('../constants');

const currentPeriod = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** GET /staff?role= */
const list = asyncHandler(async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  res.json({ success: true, staff: await User.find(filter).sort('role name') });
});

/** PUT /staff/:id (admin) - profile, commission rate, working hours, active flag */
const update = asyncHandler(async (req, res) => {
  const user = must(await User.findById(req.params.id).select('+password'), res, 'Staff member');
  const allowed = ['name', 'phone', 'role', 'commissionRate', 'workingHours', 'isActive', 'hireDate'];
  allowed.forEach((f) => req.body[f] !== undefined && (user[f] = req.body[f]));
  if (req.body.password) user.password = req.body.password;

  if (String(user._id) === String(req.user._id) && (user.isActive === false || user.role !== ROLES.ADMIN)) {
    res.status(400);
    throw new Error('You cannot deactivate or demote your own account');
  }
  await user.save();
  res.json({ success: true, user });
});

/** Stylists are always scoped to their own records. */
const scope = (req) => (req.user.role === ROLES.STYLIST ? { stylist: new mongoose.Types.ObjectId(req.user._id) } : {});

/** GET /staff/commissions?period=YYYY-MM&stylist= */
const listCommissions = asyncHandler(async (req, res) => {
  const filter = { period: req.query.period || currentPeriod() };
  if (req.user.role === ROLES.STYLIST) filter.stylist = req.user._id;
  else if (req.query.stylist) filter.stylist = req.query.stylist;

  const commissions = await Commission.find(filter)
    .populate('stylist', 'name')
    .populate({
      path: 'appointment',
      select: 'startTime services client',
      populate: { path: 'client', select: 'name' },
    })
    .sort('-createdAt');
  res.json({ success: true, commissions });
});

/** GET /staff/commissions/summary?period= - per-stylist totals */
const summary = asyncHandler(async (req, res) => {
  const match = { period: req.query.period || currentPeriod(), ...scope(req) };
  const rows = await Commission.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$stylist',
        total: { $sum: '$amount' },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, '$amount', 0] } },
        revenue: { $sum: '$baseAmount' },
        count: { $sum: 1 },
      },
    },
    { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 's' } },
    { $unwind: '$s' },
    {
      $project: {
        _id: 0,
        stylist: { _id: '$s._id', name: '$s.name', commissionRate: '$s.commissionRate' },
        total: 1, pending: 1, revenue: 1, count: 1,
      },
    },
    { $sort: { total: -1 } },
  ]);
  res.json({ success: true, summary: rows });
});

/** PATCH /staff/commissions/pay  { stylist, period } (admin) */
const markPaid = asyncHandler(async (req, res) => {
  const { stylist, period } = req.body;
  const r = await Commission.updateMany(
    { stylist, period, status: 'Pending' },
    { status: 'Paid', paidAt: new Date() }
  );
  res.json({ success: true, modified: r.modifiedCount });
});

module.exports = { list, update, listCommissions, summary, markPaid };
