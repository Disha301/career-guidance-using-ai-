const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetRole: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  questions: [
    {
      question: String,
      type: { type: String, enum: ['technical', 'behavioral', 'scenario', 'system-design', 'hr'] },
      difficulty: String,
    },
  ],
  answers: [
    {
      questionIndex: Number,
      answer: String,
    },
  ],
  aiFeedback: [
    {
      questionIndex: Number,
      technicalAccuracy: Number,
      communication: Number,
      confidence: Number,
      completeness: Number,
      problemSolving: Number,
      strengths: [String],
      weaknesses: [String],
      suggestions: [String],
    },
  ],
  score: { type: Number, default: 0 },
  interviewDate: { type: Date, default: Date.now },
  completedAt: Date,
});

module.exports = mongoose.model('MockInterview', mockInterviewSchema);
