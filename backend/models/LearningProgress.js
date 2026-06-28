const mongoose = require('mongoose');

const learningProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  roadmapId: { type: mongoose.Schema.Types.ObjectId, ref: 'Roadmap', required: true },
  roadmapProgress: { type: mongoose.Schema.Types.Mixed, default: {} },
  completedMilestones: [{ type: String }],
  updatedDate: { type: Date, default: Date.now },
});

learningProgressSchema.index({ userId: 1, roadmapId: 1 }, { unique: true });

module.exports = mongoose.model('LearningProgress', learningProgressSchema);
