const User = require('../models/User');
const Resume = require('../models/Resume');
const Assessment = require('../models/Assessment');
const MockInterview = require('../models/MockInterview');
const CareerReport = require('../models/CareerReport');

exports.stats = async (req, res, next) => {
  try {
    const [totalUsers, totalResumes, totalAssessments, totalInterviews, totalReports] =
      await Promise.all([
        User.countDocuments(),
        Resume.countDocuments(),
        Assessment.countDocuments(),
        MockInterview.countDocuments(),
        CareerReport.countDocuments(),
      ]);

    // Most popular careers (from CareerReport.recommendations[0].role)
    const popularCareers = await CareerReport.aggregate([
      { $unwind: '$recommendations' },
      { $group: { _id: '$recommendations.role', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // Average interview scores
    const avgInterviewAgg = await MockInterview.aggregate([
      { $match: { score: { $gt: 0 } } },
      { $group: { _id: null, avg: { $avg: '$score' } } },
    ]);
    const avgInterview = avgInterviewAgg[0] ? Math.round(avgInterviewAgg[0].avg) : 0;

    // Top skill gaps
    const topSkillGaps = await CareerReport.aggregate([
      { $unwind: '$skillGaps' },
      { $group: { _id: '$skillGaps.skill', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalResumes,
        totalAssessments,
        totalInterviews,
        totalReports,
        avgInterview,
        popularCareers,
        topSkillGaps,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.users = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const search = req.query.search || '';
    const query = {};
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }
    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};
