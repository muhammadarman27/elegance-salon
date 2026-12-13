const router = require('express').Router();
const c = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

const front = authorize(ROLES.ADMIN, ROLES.RECEPTIONIST); // front-desk roles

router.use(protect);
router.get('/availability', front, c.availability);
router.route('/').get(c.list).post(front, c.create); // list is auto-scoped for stylists
router.patch('/:id/reschedule', front, c.reschedule);
router.patch('/:id/status', c.updateStatus); // stylist restrictions enforced in controller
router.patch('/:id/payment', front, c.recordPayment);

module.exports = router;
