const Client = require('../models/Client');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GET /clients?q=&page=&limit=  - searchable, paginated client list */
const list = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRx(q), 'i');
    filter.$or = [{ name: rx }, { phone: rx }, { email: rx }];
  }
  const [clients, total] = await Promise.all([
    Client.find(filter)
      .populate('preferences.preferredStylist', 'name')
      .sort('-createdAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit)),
    Client.countDocuments(filter),
  ]);
  res.json({ success: true, clients, total });
});

/** GET /clients/:id - client + service history */
const getOne = asyncHandler(async (req, res) => {
  const client = must(
    await Client.findById(req.params.id).populate('preferences.preferredStylist', 'name'),
    res,
    'Client'
  );
  const history = await Appointment.find({ client: client._id })
    .populate('stylist', 'name')
    .sort('-startTime')
    .limit(50);
  res.json({ success: true, client, history });
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, client: await Client.create(req.body) });
});

const update = asyncHandler(async (req, res) => {
  const client = must(
    await Client.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }),
    res,
    'Client'
  );
  res.json({ success: true, client });
});

const remove = asyncHandler(async (req, res) => {
  must(await Client.findByIdAndDelete(req.params.id), res, 'Client');
  res.json({ success: true });
});

module.exports = { list, getOne, create, update, remove };
