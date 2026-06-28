const mongoose = require('mongoose');

const careerReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment' },
  careerGoal: String,
  recommendations: [
    {
      role: String,
      score: Number,
      explanation: String,
      growthPotential: String,
      industryDemand: String,
      learningDifficulty: String,
    },
  ],
  skillGaps: [
    {
      skill: String,
      importance: String,
      reason: String,
    },
  ],
  generatedRoadmap: { type: mongoose.Schema.Types.Mixed },
  aiSummary: String,
  reportDate: { type: Date, default: Date.now },
});

module.exports = mongoose.model('CareerReport', careerReportSchema);
