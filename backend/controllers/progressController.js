const Resume = require('../models/Resume');
const Assessment = require('../models/Assessment');
const MockInterview = require('../models/MockInterview');
const Roadmap = require('../models/Roadmap');
const LearningProgress = require('../models/LearningProgress');
const CareerReport = require('../models/CareerReport');

exports.overview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [
      resumeCount,
      assessmentCount,
      interviewCount,
      reportCount,
      latestResume,
      latestAssessment,
      latestRoadmap,
      latestProgress,
    ] = await Promise.all([
      Resume.countDocuments({ userId }),
      Assessment.countDocuments({ userId }),
      MockInterview.countDocuments({ userId }),
      CareerReport.countDocuments({ userId }),
      Resume.findOne({ userId }).sort({ uploadDate: -1 }).select('-rawText'),
      Assessment.findOne({ userId }).sort({ assessmentDate: -1 }),
      Roadmap.findOne({ userId }).sort({ generatedDate: -1 }),
      LearningProgress.findOne({ userId }).sort({ updatedDate: -1 }),
    ]);

    const interviews = await MockInterview.find({ userId }).sort({ interviewDate: -1 }).limit(20);
    const avgInterview =
      interviews.length > 0
        ? Math.round(interviews.reduce((s, i) => s + (i.score || 0), 0) / interviews.length)
        : 0;

    // Career readiness score (composite)
    const readiness = Math.min(
      100,
      Math.round(
        resumeCount * 5 +
          assessmentCount * 8 +
          interviewCount * 6 +
          avgInterview * 0.4 +
          (latestProgress ? latestProgress.completedMilestones.length * 3 : 0)
      )
    );

    res.json({
      success: true,
      overview: {
        resumeCount,
        assessmentCount,
        interviewCount,
        reportCount,
        latestResume,
        latestAssessment,
        latestRoadmap,
        latestProgress,
        avgInterview,
        readiness,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.charts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const interviews = await MockInterview.find({ userId })
      .sort({ interviewDate: 1 })
      .select('score interviewDate targetRole');
    const assessments = await Assessment.find({ userId })
      .sort({ assessmentDate: 1 })
      .select('assessmentDate');
    const resumes = await Resume.find({ userId })
      .sort({ uploadDate: 1 })
      .select('uploadDate extractedSkills');

    const interviewSeries = interviews.map((i) => ({
      label: new Date(i.interviewDate).toLocaleDateString(),
      score: i.score,
      role: i.targetRole,
    }));
    const skillGrowth = resumes.map((r) => ({
      label: new Date(r.uploadDate).toLocaleDateString(),
      count: (r.extractedSkills || []).length,
    }));
    const assessmentTimeline = assessments.map((a) => ({
      label: new Date(a.assessmentDate).toLocaleDateString(),
    }));

    // Roadmap progress %
    const latestRoadmap = await Roadmap.findOne({ userId }).sort({ generatedDate: -1 });
    let roadmapPercent = 0;
    if (latestRoadmap) {
      const progress = await LearningProgress.findOne({
        userId,
        roadmapId: latestRoadmap._id,
      });
      const totalMilestones = (() => {
        let count = 0;
        for (let i = 1; i <= 6; i++) {
          const m = latestRoadmap.roadmapData?.[`month${i}`];
          if (m && Array.isArray(m.milestones)) count += m.milestones.length;
        }
        return count || 1;
      })();
      const done = progress?.completedMilestones?.length || 0;
      roadmapPercent = Math.round((done / totalMilestones) * 100);
    }

    res.json({
      success: true,
      charts: {
        interviewSeries,
        skillGrowth,
        assessmentTimeline,
        roadmapPercent,
      },
    });
  } catch (err) {
    next(err);
  }
};
