const { safeChatJSON } = require('../config/openai');

async function analyzeSkillGap({ currentSkills = [], targetRole }) {
  const fallback = {
    missingSkills: [
      { skill: 'System Design', importance: 'High', reason: 'Critical for senior roles.' },
      { skill: 'Cloud Platforms (AWS/GCP)', importance: 'High', reason: 'Modern deployments rely on cloud.' },
      { skill: 'Testing & CI/CD', importance: 'Medium', reason: 'Essential for production code.' },
    ],
    importantTechnologies: ['Docker', 'Kubernetes', 'TypeScript', 'GraphQL'],
    certificationsNeeded: ['AWS Certified Developer', 'Professional Scrum Master'],
    projectsNeeded: [
      'Build a full-stack SaaS with auth, billing, and dashboards.',
      'Deploy a microservices architecture to a cloud provider.',
      'Open-source contribution to a popular framework.',
    ],
    interviewTopics: [
      'Data structures & algorithms',
      'System design at scale',
      'Behavioral STAR stories',
    ],
  };

  const messages = [
    {
      role: 'system',
      content:
        'You are a senior technical recruiter and career coach. Respond with valid JSON only.',
    },
    {
      role: 'user',
      content: `Given the user's current skills and a target role, perform a skill gap analysis. Return JSON with:
- missingSkills: array of {skill, importance (Low/Medium/High/Critical), reason}
- importantTechnologies: array of strings
- certificationsNeeded: array of strings
- projectsNeeded: array of strings (concrete project ideas)
- interviewTopics: array of strings (topics to study)

Current skills: ${JSON.stringify(currentSkills)}
Target role: ${targetRole}`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.5 });
  return {
    missingSkills: data.missingSkills || fallback.missingSkills,
    importantTechnologies: data.importantTechnologies || fallback.importantTechnologies,
    certificationsNeeded: data.certificationsNeeded || fallback.certificationsNeeded,
    projectsNeeded: data.projectsNeeded || fallback.projectsNeeded,
    interviewTopics: data.interviewTopics || fallback.interviewTopics,
  };
}

module.exports = { analyzeSkillGap };
