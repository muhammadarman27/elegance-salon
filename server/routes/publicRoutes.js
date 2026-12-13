const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/publicController');

// Spam protection for write endpoints
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many requests, please try again later' },
});

router.get('/services', c.listServices);
router.get('/testimonials', c.testimonials);
router.get('/availability', c.availability);
router.post('/book', writeLimiter, c.book);
router.post('/feedback', writeLimiter, c.submitFeedback);

module.exports = router;
