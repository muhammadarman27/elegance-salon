const router = require('express').Router();
const c = require('../controllers/feedbackController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN));
router.get('/', c.list);
router.patch('/:id', c.moderate);
router.delete('/:id', c.remove);

module.exports = router;
