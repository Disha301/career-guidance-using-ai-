const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { create, list, getOne } = require('../controllers/assessmentController');

const router = express.Router();
router.use(protect);

router.post('/', create);
router.get('/', list);
router.get('/:id', getOne);

module.exports = router;
