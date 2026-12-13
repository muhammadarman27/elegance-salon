const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Client = require('../models/Client');
const Commission = require('../models/Commission');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { localDateStr } = require('../utils/slots');
const { APPOINTMENT_STATUS: S } = require('../constants');

const TZ = process.env.TIMEZONE || 'Asia/Karachi';
const NET = { $subtract: ['$totalAmount', '$discount'] }; // revenue per appointment after discount

/** GET /reports/summary - headline numbers for the dashboard cards */
const summary = asyncHandler(async (req, res) => {
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayAppointments, monthRev, totalClients, lowStockCount, pendingComm] = await Promise.all([
    Appointment.countDocuments({ startTime: { $gte: dayStart, $lt: dayEnd }, status: { $ne: S.CANCELLED } }),
    Appointment.aggregate([
      { $match: { status: S.COMPLETED, startTime: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: NET } } },
    ]),
    Client.countDocuments(),
    Inventory.countDocuments({ isActive: true, $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }),
    Commission.aggregate([
      { $match: { status: 'Pending' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  res.json({
    success: true,
    summary: {
      todayAppointments,
      monthRevenue: monthRev[0]?.total || 0,
      totalClients,
      lowStockCount,
      pendingCommission: pendingComm[0]?.total || 0,
    },
  });
});

/** GET /reports/overview?days=30 - all chart datasets in one round trip */
const overview = asyncHandler(async (req, res) => {
  const days = Math.min(Number(req.query.days) || 30, 365);
  const since = new Date();
  since.setDate(since.getDate() - days + 1);
  since.setHours(0, 0, 0, 0);

  const StockMovement = mongoose.model('StockMovement');
  const inRange = { startTime: { $gte: since } };

  const [rev, popular, peak, stylists, usage] = await Promise.all([
    Appointment.aggregate([
      { $match: { status: S.COMPLETED, ...inRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime', timezone: TZ } },
          revenue: { $sum: NET },
        },
      },
    ]),
    Appointment.aggregate([
      { $match: { status: { $ne: S.CANCELLED }, ...inRange } },
      { $unwind: '$services' },
      { $group: { _id: '$services.name', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
      { $project: { _id: 0, name: '$_id', count: 1 } },
    ]),
    Appointment.aggregate([
      { $match: { status: { $ne: S.CANCELLED }, ...inRange } },
      { $group: { _id: { $hour: { date: '$startTime', timezone: TZ } }, count: { $sum: 1 } } },
      { $project: { _id: 0, hour: '$_id', count: 1 } },
    ]),
    Appointment.aggregate([
      { $match: { status: S.COMPLETED, ...inRange } },
      { $group: { _id: '$stylist', revenue: { $sum: NET }, count: { $sum: 1 } } },
      { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 's' } },
      { $unwind: '$s' },
      { $project: { _id: 0, name: '$s.name', revenue: 1, count: 1 } },
      { $sort: { revenue: -1 } },
    ]),
    StockMovement.aggregate([
      { $match: { change: { $lt: 0 }, createdAt: { $gte: since } } },
      { $group: { _id: '$item', used: { $sum: { $multiply: ['$change', -1] } } } },
      { $sort: { used: -1 } },
      { $limit: 6 },
      { $lookup: { from: Inventory.collection.name, localField: '_id', foreignField: '_id', as: 'i' } },
      { $unwind: '$i' },
      { $project: { _id: 0, name: '$i.name', used: 1 } },
    ]),
  ]);

  // Fill days with no sales so the line chart has a continuous axis
  const map = new Map(rev.map((r) => [r._id, r.revenue]));
  const revenueByDay = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = localDateStr(d);
    revenueByDay.push({ date: key.slice(5), revenue: map.get(key) || 0 });
  }

  res.json({
    success: true,
    revenueByDay,
    popularServices: popular,
    peakHours: peak,
    stylistPerformance: stylists,
    inventoryUsage: usage,
  });
});

module.exports = { summary, overview };
