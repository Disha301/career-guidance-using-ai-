const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { generate, list, getOne, updateProgress } = require('../controllers/roadmapController');

const router = express.Router();
router.use(protect);

router.post('/generate', generate);
router.get('/', list);
router.get('/:id', getOne);
router.patch('/:id/progress', updateProgress);

module.exports = router;
