const mongoose = require('mongoose');

const roadmapSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetRole: { type: String, required: true },
  roadmapData: { type: mongoose.Schema.Types.Mixed, required: true },
  generatedDate: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Roadmap', roadmapSchema);
