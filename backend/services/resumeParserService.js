const fs = require('fs');
const pdfParse = require('pdf-parse');
const { safeChatJSON } = require('../config/openai');

/**
 * Extract raw text from a PDF resume file.
 */
async function extractTextFromPDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text || '';
}

/**
 * Use AI to extract structured info from a raw resume text.
 * Falls back to a heuristic extractor if no API key.
 */
async function parseResume(rawText) {
  const fallback = heuristicParse(rawText);

  const messages = [
    {
      role: 'system',
      content:
        'You are an expert resume parser. Extract structured information from resume text. Always respond with valid JSON.',
    },
    {
      role: 'user',
      content: `Extract the following from this resume text and return JSON with keys: skills (array of strings), projects (array of {name, description, technologies:[string]}), education (array of {degree, institution, year, field}), experience (array of {role, company, duration, description}), certifications (array of strings).

Resume text:
"""${rawText.slice(0, 8000)}"""`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.2, max_tokens: 2000 });
  return {
    extractedSkills: Array.isArray(data.skills) ? data.skills : fallback.skills,
    extractedProjects: Array.isArray(data.projects) ? data.projects : fallback.projects,
    extractedEducation: Array.isArray(data.education) ? data.education : fallback.education,
    extractedExperience: Array.isArray(data.experience) ? data.experience : fallback.experience,
    extractedCertifications: Array.isArray(data.certifications)
      ? data.certifications
      : fallback.certifications,
  };
}

/**
 * Heuristic fallback if OpenAI is unavailable.
 */
function heuristicParse(text) {
  const lower = text.toLowerCase();
  const skillKeywords = [
    'javascript','typescript','python','java','c++','c#','go','rust','ruby','php',
    'react','vue','angular','node.js','express','django','flask','spring','rails',
    'mongodb','postgresql','mysql','redis','sqlite','sql','nosql',
    'aws','azure','gcp','docker','kubernetes','terraform','jenkins','ci/cd',
    'html','css','tailwind','sass','bootstrap',
    'git','github','gitlab','jira','agile','scrum',
    'machine learning','deep learning','tensorflow','pytorch','pandas','numpy','sklearn',
    'figma','photoshop','illustrator',
    'communication','leadership','teamwork','problem solving','critical thinking',
  ];
  const skills = skillKeywords.filter((kw) => lower.includes(kw));
  return {
    skills,
    projects: [],
    education: [],
    experience: [],
    certifications: [],
  };
}

/**
 * AI-powered comparison between two resumes.
 */
async function compareResumes(resumeA, resumeB) {
  const fallback = {
    newSkills: (resumeB.extractedSkills || []).filter(
      (s) => !(resumeA.extractedSkills || []).includes(s)
    ),
    removedSkills: (resumeA.extractedSkills || []).filter(
      (s) => !(resumeB.extractedSkills || []).includes(s)
    ),
    experienceGrowth: `Resume B lists ${(resumeB.extractedExperience || []).length} experience entries vs ${(resumeA.extractedExperience || []).length} in Resume A.`,
    projectGrowth: `Resume B lists ${(resumeB.extractedProjects || []).length} projects vs ${(resumeA.extractedProjects || []).length} in Resume A.`,
    improvementScore: Math.min(
      100,
      50 +
        ((resumeB.extractedSkills || []).length - (resumeA.extractedSkills || []).length) * 3 +
        ((resumeB.extractedProjects || []).length - (resumeA.extractedProjects || []).length) * 5
    ),
    summary: 'Heuristic comparison generated without AI.',
  };

  const messages = [
    {
      role: 'system',
      content:
        'You are a career coach comparing two versions of a resume. Respond with valid JSON only.',
    },
    {
      role: 'user',
      content: `Compare these two resumes (A=older, B=newer) and return JSON with: newSkills (array), removedSkills (array), experienceGrowth (string), projectGrowth (string), improvementScore (0-100 integer), summary (string with 2-3 sentences).

Resume A:
${JSON.stringify({
  skills: resumeA.extractedSkills,
  projects: resumeA.extractedProjects,
  experience: resumeA.extractedExperience,
})}

Resume B:
${JSON.stringify({
  skills: resumeB.extractedSkills,
  projects: resumeB.extractedProjects,
  experience: resumeB.extractedExperience,
})}`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.4 });
  return {
    newSkills: data.newSkills || fallback.newSkills,
    removedSkills: data.removedSkills || fallback.removedSkills,
    experienceGrowth: data.experienceGrowth || fallback.experienceGrowth,
    projectGrowth: data.projectGrowth || fallback.projectGrowth,
    improvementScore:
      typeof data.improvementScore === 'number' ? data.improvementScore : fallback.improvementScore,
    summary: data.summary || fallback.summary,
  };
}

module.exports = { extractTextFromPDF, parseResume, compareResumes };
