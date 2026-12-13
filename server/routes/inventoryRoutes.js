const router = require('express').Router();
const c = require('../controllers/inventoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN, ROLES.RECEPTIONIST));
router.get('/orders', c.listOrders);
router.patch('/orders/:id', c.updateOrder);
router.route('/').get(c.list).post(c.create);
router.patch('/:id/adjust', c.adjust);
router.route('/:id').put(c.update).delete(authorize(ROLES.ADMIN), c.remove);

module.exports = router;
