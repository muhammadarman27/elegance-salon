const router = require('express').Router();
const c = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN, ROLES.RECEPTIONIST));
router.get('/summary', c.summary);
router.get('/overview', c.overview);

module.exports = router;
