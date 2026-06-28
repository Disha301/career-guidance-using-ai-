const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { protect } = require('../middleware/authMiddleware');
const {
  upload: uploadCtrl,
  list,
  getOne,
  download,
  compare,
} = require('../controllers/resumeController');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads', 'resumes');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, `${Date.now()}-${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed'));
    }
    cb(null, true);
  },
});

router.use(protect);
router.post('/upload', upload.single('resume'), uploadCtrl);
router.get('/', list);
router.post('/compare', compare);
router.get('/:id', getOne);
router.get('/:id/download', download);

module.exports = router;
