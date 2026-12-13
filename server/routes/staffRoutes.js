const router = require('express').Router();
const c = require('../controllers/staffController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect);
// Commission routes first so "/commissions" is not captured by "/:id"
router.get('/commissions/summary', authorize(ROLES.ADMIN, ROLES.STYLIST), c.summary);
router.get('/commissions', authorize(ROLES.ADMIN, ROLES.STYLIST), c.listCommissions);
router.patch('/commissions/pay', authorize(ROLES.ADMIN), c.markPaid);
router.get('/', authorize(ROLES.ADMIN, ROLES.RECEPTIONIST), c.list);
router.put('/:id', authorize(ROLES.ADMIN), c.update);

module.exports = router;
