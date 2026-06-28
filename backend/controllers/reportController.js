const Resume = require('../models/Resume');
const Assessment = require('../models/Assessment');
const CareerReport = require('../models/CareerReport');
const Roadmap = require('../models/Roadmap');
const MockInterview = require('../models/MockInterview');
const User = require('../models/User');
const { generateRecommendations } = require('../services/careerRecommendationService');
const { analyzeSkillGap } = require('../services/skillGapService');
const { generateCareerReportPDF } = require('../services/pdfService');

exports.generate = async (req, res, next) => {
  try {
    const { assessmentId, careerGoal } = req.body;
    if (!assessmentId) {
      return res.status(400).json({ success: false, message: 'assessmentId is required' });
    }
    const assessment = await Assessment.findOne({ _id: assessmentId, userId: req.user._id });
    if (!assessment) return res.status(404).json({ success: false, message: 'Assessment not found' });

    const resume = await Resume.findOne({ userId: req.user._id }).sort({ uploadDate: -1 });

    const { recommendations, aiSummary } = await generateRecommendations({
      resume,
      assessment,
      careerGoal,
    });

    // Default skill gap using top recommendation as target
    const topRole =
      careerGoal || (recommendations[0] && recommendations[0].role) || 'Software Engineer';
    const gapAnalysis = await analyzeSkillGap({
      currentSkills: resume?.extractedSkills || [],
      targetRole: topRole,
    });

    const report = await CareerReport.create({
      userId: req.user._id,
      assessmentId,
      careerGoal: topRole,
      recommendations,
      skillGaps: gapAnalysis.missingSkills,
      aiSummary,
    });

    res.status(201).json({ success: true, report, gapAnalysis });
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const total = await CareerReport.countDocuments({ userId: req.user._id });
    const reports = await CareerReport.find({ userId: req.user._id })
      .sort({ reportDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({
      success: true,
      data: reports,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const r = await CareerReport.findOne({ _id: req.params.id, userId: req.user._id });
    if (!r) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, report: r });
  } catch (err) {
    next(err);
  }
};

exports.skillGap = async (req, res, next) => {
  try {
    const { targetRole } = req.body;
    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'targetRole is required' });
    }
    const resume = await Resume.findOne({ userId: req.user._id }).sort({ uploadDate: -1 });
    const analysis = await analyzeSkillGap({
      currentSkills: resume?.extractedSkills || [],
      targetRole,
    });
    res.json({ success: true, analysis });
  } catch (err) {
    next(err);
  }
};

exports.downloadPDF = async (req, res, next) => {
  try {
    const report = await CareerReport.findOne({ _id: req.params.id, userId: req.user._id });
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });

    const user = await User.findById(req.user._id);
    const assessment = report.assessmentId
      ? await Assessment.findById(report.assessmentId)
      : null;
    const resume = await Resume.findOne({ userId: req.user._id }).sort({ uploadDate: -1 });
    const roadmap = await Roadmap.findOne({ userId: req.user._id }).sort({ generatedDate: -1 });
    const interviews = await MockInterview.find({ userId: req.user._id })
      .sort({ interviewDate: -1 })
      .limit(10);

    const filePath = await generateCareerReportPDF({
      user,
      report,
      assessment,
      roadmap,
      interviews,
      resume,
    });

    res.download(filePath, `careeros-report-${report._id}.pdf`);
  } catch (err) {
    next(err);
  }
};
