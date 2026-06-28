const { safeChatJSON } = require('../config/openai');

function buildFallback(targetRole) {
  const base = (idx, theme) => ({
    title: `Month ${idx}: ${theme}`,
    topics: [
      `${theme} fundamentals`,
      `Practical patterns in ${theme.toLowerCase()}`,
      `Advanced ${theme.toLowerCase()} concepts`,
    ],
    projects: [
      `Build a starter project applying ${theme.toLowerCase()} concepts.`,
      `Extend the project with a real database and authentication.`,
    ],
    resources: [
      `Official ${theme} documentation`,
      `One reputable online course on ${theme}`,
      `Two YouTube series on ${theme.toLowerCase()}`,
    ],
    milestones: [
      `Complete ${theme} learning path`,
      `Ship project to GitHub with README`,
      `Get feedback from one peer or mentor`,
    ],
  });

  const themes = [
    'Foundations',
    'Core Skills',
    'Frameworks & Tools',
    'Real Projects',
    'System Design & Scale',
    'Interview Prep & Portfolio',
  ];
  const data = {};
  themes.forEach((t, i) => {
    data[`month${i + 1}`] = base(i + 1, t);
  });
  data.targetRole = targetRole;
  return data;
}

async function generateRoadmap({ targetRole, currentSkills = [], skillGaps = [] }) {
  const fallback = buildFallback(targetRole);

  const messages = [
    {
      role: 'system',
      content:
        'You are an expert career coach generating 6-month learning roadmaps. Respond with valid JSON only.',
    },
    {
      role: 'user',
      content: `Create a personalized 6-month roadmap for a learner targeting the role: "${targetRole}".

Current skills: ${JSON.stringify(currentSkills)}
Known skill gaps: ${JSON.stringify(skillGaps)}

Return JSON with keys month1..month6. Each month must include:
- title: short string like "Month 1: Foundations"
- topics: array of 4-6 strings
- projects: array of 2-3 concrete project ideas
- resources: array of 3-5 specific resources (courses, books, docs)
- milestones: array of 3-4 measurable milestones

Also include "targetRole": "${targetRole}".`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.6, max_tokens: 2500 });
  // Ensure all 6 months present
  for (let i = 1; i <= 6; i++) {
    if (!data[`month${i}`]) data[`month${i}`] = fallback[`month${i}`];
  }
  data.targetRole = targetRole;
  return data;
}

module.exports = { generateRoadmap };
