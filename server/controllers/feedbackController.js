const Feedback = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');
const must = require('../utils/must');

const list = asyncHandler(async (req, res) => {
  res.json({ success: true, feedback: await Feedback.find().sort('-createdAt').limit(30) });
});

/** PATCH /feedback/:id  { isApproved } - approved feedback appears as testimonials */
const moderate = asyncHandler(async (req, res) => {
  const fb = must(
    await Feedback.findByIdAndUpdate(req.params.id, { isApproved: !!req.body.isApproved }, { new: true }),
    res,
    'Feedback'
  );
  res.json({ success: true, feedback: fb });
});

const remove = asyncHandler(async (req, res) => {
  must(await Feedback.findByIdAndDelete(req.params.id), res, 'Feedback');
  res.json({ success: true });
});

module.exports = { list, moderate, remove };
