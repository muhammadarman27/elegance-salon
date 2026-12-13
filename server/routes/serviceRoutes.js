const router = require('express').Router();
const c = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect);
router.get('/', c.list);
router.post('/', authorize(ROLES.ADMIN), c.create);
router.route('/:id').put(authorize(ROLES.ADMIN), c.update).delete(authorize(ROLES.ADMIN), c.remove);

module.exports = router;
