const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  originalFileName: { type: String, required: true },
  storedFileName: { type: String, required: true },
  uploadDate: { type: Date, default: Date.now },
  extractedSkills: [{ type: String }],
  extractedProjects: [
    {
      name: String,
      description: String,
      technologies: [String],
    },
  ],
  extractedEducation: [
    {
      degree: String,
      institution: String,
      year: String,
      field: String,
    },
  ],
  extractedExperience: [
    {
      role: String,
      company: String,
      duration: String,
      description: String,
    },
  ],
  extractedCertifications: [{ type: String }],
  rawText: { type: String },
});

module.exports = mongoose.model('Resume', resumeSchema);
