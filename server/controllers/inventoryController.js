const mongoose = require('mongoose');
const Inventory = require('../models/Inventory');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');

const PurchaseOrder = () => mongoose.model('PurchaseOrder');
const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GET /inventory?q=&low=true */
const list = asyncHandler(async (req, res) => {
  const { q, low } = req.query;
  const filter = { isActive: true };
  if (q) filter.name = new RegExp(escapeRx(q), 'i');
  let items = await Inventory.find(filter).sort('name');
  if (low === 'true') items = items.filter((i) => i.isLowStock);
  res.json({ success: true, items });
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, item: await Inventory.create(req.body) });
});

/** PUT /inventory/:id - uses save() so the low-stock hook fires if threshold/quantity changed */
const update = asyncHandler(async (req, res) => {
  const item = must(await Inventory.findById(req.params.id), res, 'Item');
  item.set(req.body);
  await item.save();
  res.json({ success: true, item });
});

/** DELETE /inventory/:id - soft delete to keep stock history intact */
const remove = asyncHandler(async (req, res) => {
  const item = must(await Inventory.findById(req.params.id), res, 'Item');
  item.isActive = false;
  await item.save();
  res.json({ success: true });
});

/** PATCH /inventory/:id/adjust  { delta, reason } */
const adjust = asyncHandler(async (req, res) => {
  const item = must(await Inventory.findById(req.params.id), res, 'Item');
  const delta = Number(req.body.delta);
  if (!delta) {
    res.status(400);
    throw new Error('Quantity change must be a non-zero number');
  }
  try {
    await item.adjustStock(delta, req.body.reason || 'Adjustment', req.user._id);
  } catch (e) {
    res.status(400);
    throw e;
  }
  res.json({ success: true, item });
});

/** GET /inventory/orders?status= */
const listOrders = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const orders = await PurchaseOrder().find(filter).sort('-createdAt').limit(100);
  res.json({ success: true, orders });
});

/** PATCH /inventory/orders/:id  { status } - receiving an order restocks the item */
const updateOrder = asyncHandler(async (req, res) => {
  const po = must(await PurchaseOrder().findById(req.params.id), res, 'Purchase order');
  if (['Received', 'Cancelled'].includes(po.status)) {
    res.status(400);
    throw new Error(`Order is already ${po.status.toLowerCase()}`);
  }
  po.status = req.body.status;
  if (po.status === 'Received') {
    po.receivedAt = new Date();
    const item = must(await Inventory.findById(po.item), res, 'Item');
    await item.adjustStock(po.quantity, 'Restock', req.user._id, po._id);
  }
  await po.save();
  res.json({ success: true, order: po });
});

module.exports = { list, create, update, remove, adjust, listOrders, updateOrder };
