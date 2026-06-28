const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  interests: [{ type: String }],
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  personalityTraits: [{ type: String }],
  careerGoals: [{ type: String }],
  assessmentDate: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Assessment', assessmentSchema);
