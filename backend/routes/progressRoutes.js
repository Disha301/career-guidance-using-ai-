const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { overview, charts } = require('../controllers/progressController');

const router = express.Router();
router.use(protect);

router.get('/overview', overview);
router.get('/charts', charts);

module.exports = router;
