const Assessment = require('../models/Assessment');

exports.create = async (req, res, next) => {
  try {
    const { answers = {}, interests = [], strengths = [], weaknesses = [], personalityTraits = [], careerGoals = [] } = req.body;

    const assessment = await Assessment.create({
      userId: req.user._id,
      answers,
      interests,
      strengths,
      weaknesses,
      personalityTraits,
      careerGoals,
    });
    res.status(201).json({ success: true, assessment });
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const total = await Assessment.countDocuments({ userId: req.user._id });
    const assessments = await Assessment.find({ userId: req.user._id })
      .sort({ assessmentDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: assessments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const a = await Assessment.findOne({ _id: req.params.id, userId: req.user._id });
    if (!a) return res.status(404).json({ success: false, message: 'Assessment not found' });
    res.json({ success: true, assessment: a });
  } catch (err) {
    next(err);
  }
};
