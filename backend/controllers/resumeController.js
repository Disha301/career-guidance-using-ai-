const fs = require('fs');
const path = require('path');
const Resume = require('../models/Resume');
const { extractTextFromPDF, parseResume, compareResumes } = require('../services/resumeParserService');

exports.upload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const filePath = req.file.path;
    let rawText = '';
    try {
      rawText = await extractTextFromPDF(filePath);
    } catch (err) {
      console.warn('PDF parse failed:', err.message);
    }
    const extracted = await parseResume(rawText);

    const resume = await Resume.create({
      userId: req.user._id,
      originalFileName: req.file.originalname,
      storedFileName: req.file.filename,
      rawText: rawText.slice(0, 20000),
      ...extracted,
    });

    res.status(201).json({ success: true, resume });
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const search = req.query.search || '';

    const query = { userId: req.user._id };
    if (search) {
      query.$or = [
        { originalFileName: new RegExp(search, 'i') },
        { extractedSkills: new RegExp(search, 'i') },
      ];
    }

    const total = await Resume.countDocuments(query);
    const resumes = await Resume.find(query)
      .sort({ uploadDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-rawText');

    res.json({
      success: true,
      data: resumes,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resume) return res.status(404).json({ success: false, message: 'Resume not found' });
    res.json({ success: true, resume });
  } catch (err) {
    next(err);
  }
};

exports.download = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resume) return res.status(404).json({ success: false, message: 'Resume not found' });
    const filePath = path.join(__dirname, '..', 'uploads', 'resumes', resume.storedFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File missing on server' });
    }
    res.download(filePath, resume.originalFileName);
  } catch (err) {
    next(err);
  }
};

exports.compare = async (req, res, next) => {
  try {
    const { resumeIdA, resumeIdB } = req.body;
    if (!resumeIdA || !resumeIdB) {
      return res.status(400).json({ success: false, message: 'Both resume IDs are required' });
    }
    const [resumeA, resumeB] = await Promise.all([
      Resume.findOne({ _id: resumeIdA, userId: req.user._id }),
      Resume.findOne({ _id: resumeIdB, userId: req.user._id }),
    ]);
    if (!resumeA || !resumeB) {
      return res.status(404).json({ success: false, message: 'One or both resumes not found' });
    }
    const comparison = await compareResumes(resumeA, resumeB);
    res.json({ success: true, comparison, resumeA: resumeA._id, resumeB: resumeB._id });
  } catch (err) {
    next(err);
  }
};
