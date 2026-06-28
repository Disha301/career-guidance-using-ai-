const Roadmap = require('../models/Roadmap');
const Resume = require('../models/Resume');
const LearningProgress = require('../models/LearningProgress');
const { generateRoadmap } = require('../services/roadmapService');
const { analyzeSkillGap } = require('../services/skillGapService');

exports.generate = async (req, res, next) => {
  try {
    const { targetRole } = req.body;
    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'targetRole is required' });
    }
    const resume = await Resume.findOne({ userId: req.user._id }).sort({ uploadDate: -1 });
    const currentSkills = resume?.extractedSkills || [];
    const gap = await analyzeSkillGap({ currentSkills, targetRole });

    const roadmapData = await generateRoadmap({
      targetRole,
      currentSkills,
      skillGaps: gap.missingSkills.map((g) => g.skill),
    });

    const roadmap = await Roadmap.create({
      userId: req.user._id,
      targetRole,
      roadmapData,
    });

    // Init learning progress
    await LearningProgress.create({
      userId: req.user._id,
      roadmapId: roadmap._id,
      roadmapProgress: {},
      completedMilestones: [],
    });

    res.status(201).json({ success: true, roadmap });
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const total = await Roadmap.countDocuments({ userId: req.user._id });
    const roadmaps = await Roadmap.find({ userId: req.user._id })
      .sort({ generatedDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({
      success: true,
      data: roadmaps,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const r = await Roadmap.findOne({ _id: req.params.id, userId: req.user._id });
    if (!r) return res.status(404).json({ success: false, message: 'Roadmap not found' });
    const progress = await LearningProgress.findOne({ userId: req.user._id, roadmapId: r._id });
    res.json({ success: true, roadmap: r, progress });
  } catch (err) {
    next(err);
  }
};

exports.updateProgress = async (req, res, next) => {
  try {
    const { milestone, completed } = req.body;
    if (!milestone) {
      return res.status(400).json({ success: false, message: 'milestone is required' });
    }
    const roadmap = await Roadmap.findOne({ _id: req.params.id, userId: req.user._id });
    if (!roadmap) return res.status(404).json({ success: false, message: 'Roadmap not found' });

    let progress = await LearningProgress.findOne({
      userId: req.user._id,
      roadmapId: roadmap._id,
    });
    if (!progress) {
      progress = await LearningProgress.create({
        userId: req.user._id,
        roadmapId: roadmap._id,
        completedMilestones: [],
        roadmapProgress: {},
      });
    }

    const set = new Set(progress.completedMilestones);
    if (completed) set.add(milestone);
    else set.delete(milestone);
    progress.completedMilestones = Array.from(set);
    progress.updatedDate = new Date();
    await progress.save();

    res.json({ success: true, progress });
  } catch (err) {
    next(err);
  }
};
