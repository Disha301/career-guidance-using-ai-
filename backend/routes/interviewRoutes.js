const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { generate, submit, list, getOne } = require('../controllers/interviewController');

const router = express.Router();
router.use(protect);

router.post('/generate', generate);
router.post('/:id/submit', submit);
router.get('/', list);
router.get('/:id', getOne);

module.exports = router;
