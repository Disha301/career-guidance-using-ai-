const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  generate,
  list,
  getOne,
  skillGap,
  downloadPDF,
} = require('../controllers/reportController');

const router = express.Router();
router.use(protect);

router.post('/generate', generate);
router.post('/skill-gap', skillGap);
router.get('/', list);
router.get('/:id', getOne);
router.get('/:id/pdf', downloadPDF);

module.exports = router;
