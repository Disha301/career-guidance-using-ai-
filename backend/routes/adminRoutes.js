const express = require('express');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { stats, users } = require('../controllers/adminController');

const router = express.Router();
router.use(protect, adminOnly);

router.get('/stats', stats);
router.get('/users', users);

module.exports = router;
