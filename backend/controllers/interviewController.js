const MockInterview = require('../models/MockInterview');
const Resume = require('../models/Resume');
const Assessment = require('../models/Assessment');
const { generateQuestions, evaluateAnswers } = require('../services/interviewService');
const { analyzeSkillGap } = require('../services/skillGapService');

exports.generate = async (req, res, next) => {
  try {
    const { targetRole, difficulty = 'medium' } = req.body;
    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'targetRole is required' });
    }
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      return res.status(400).json({ success: false, message: 'Invalid difficulty' });
    }

    const resume = await Resume.findOne({ userId: req.user._id }).sort({ uploadDate: -1 });
    const assessment = await Assessment.findOne({ userId: req.user._id }).sort({
      assessmentDate: -1,
    });
    const gap = await analyzeSkillGap({
      currentSkills: resume?.extractedSkills || [],
      targetRole,
    });

    const questions = await generateQuestions({
      targetRole,
      difficulty,
      resume,
      assessment,
      skillGaps: gap.missingSkills,
    });

    const interview = await MockInterview.create({
      userId: req.user._id,
      targetRole,
      difficulty,
      questions,
      answers: [],
      aiFeedback: [],
      score: 0,
    });

    res.status(201).json({ success: true, interview });
  } catch (err) {
    next(err);
  }
};

exports.submit = async (req, res, next) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers) || !answers.length) {
      return res.status(400).json({ success: false, message: 'answers array is required' });
    }
    const interview = await MockInterview.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });

    interview.answers = answers;
    const { feedback, score } = await evaluateAnswers({
      questions: interview.questions,
      answers,
    });
    interview.aiFeedback = feedback;
    interview.score = score;
    interview.completedAt = new Date();
    await interview.save();

    res.json({ success: true, interview });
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
    if (search) query.targetRole = new RegExp(search, 'i');

    const total = await MockInterview.countDocuments(query);
    const interviews = await MockInterview.find(query)
      .sort({ interviewDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({
      success: true,
      data: interviews,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const i = await MockInterview.findOne({ _id: req.params.id, userId: req.user._id });
    if (!i) return res.status(404).json({ success: false, message: 'Interview not found' });
    res.json({ success: true, interview: i });
  } catch (err) {
    next(err);
  }
};
