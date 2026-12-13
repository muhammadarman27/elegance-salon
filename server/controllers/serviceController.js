const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');

const list = asyncHandler(async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { isActive: true };
  res.json({ success: true, services: await Service.find(filter).sort('category name') });
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, service: await Service.create(req.body) });
});

const update = asyncHandler(async (req, res) => {
  const service = must(
    await Service.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }),
    res,
    'Service'
  );
  res.json({ success: true, service });
});

const remove = asyncHandler(async (req, res) => {
  must(await Service.findByIdAndDelete(req.params.id), res, 'Service');
  res.json({ success: true });
});

module.exports = { list, create, update, remove };
