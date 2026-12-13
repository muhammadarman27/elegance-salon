const router = require('express').Router();
const c = require('../controllers/clientController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN, ROLES.RECEPTIONIST));
router.route('/').get(c.list).post(c.create);
router.route('/:id').get(c.getOne).put(c.update).delete(authorize(ROLES.ADMIN), c.remove);

module.exports = router;
