const { safeChatJSON, safeChatText } = require('../config/openai');

async function generateRecommendations({ resume, assessment, careerGoal }) {
  const fallback = {
    recommendations: [
      {
        role: 'Full-Stack Developer',
        score: 82,
        explanation:
          'Your skills in JavaScript and web frameworks align well with full-stack development.',
        growthPotential: 'High',
        industryDemand: 'Very High',
        learningDifficulty: 'Medium',
      },
      {
        role: 'Data Analyst',
        score: 74,
        explanation: 'Your analytical strengths suggest a strong fit for data-driven roles.',
        growthPotential: 'High',
        industryDemand: 'High',
        learningDifficulty: 'Medium',
      },
      {
        role: 'Product Manager',
        score: 68,
        explanation:
          'Strong communication and problem solving make product management a viable path.',
        growthPotential: 'Very High',
        industryDemand: 'High',
        learningDifficulty: 'Medium-Hard',
      },
    ],
    aiSummary:
      'Based on your profile, you have a strong foundation in technology and analytical thinking. Focus on building production-grade projects and developing soft skills to accelerate your career.',
  };

  const messages = [
    {
      role: 'system',
      content:
        'You are an expert career advisor. Always respond with valid JSON containing the requested fields.',
    },
    {
      role: 'user',
      content: `Generate the top 5 career recommendations for this user. Respond with JSON containing:
- recommendations: array of {role, score (0-100 integer), explanation, growthPotential (Low/Medium/High/Very High), industryDemand (Low/Medium/High/Very High), learningDifficulty (Easy/Medium/Hard/Very Hard)}
- aiSummary: 3-4 sentence overall career narrative

USER PROFILE:
Career goal: ${careerGoal || 'Not specified'}
Resume skills: ${JSON.stringify(resume?.extractedSkills || [])}
Resume experience: ${JSON.stringify(resume?.extractedExperience || [])}
Resume education: ${JSON.stringify(resume?.extractedEducation || [])}
Assessment interests: ${JSON.stringify(assessment?.interests || [])}
Assessment strengths: ${JSON.stringify(assessment?.strengths || [])}
Assessment personality: ${JSON.stringify(assessment?.personalityTraits || [])}
Assessment career goals: ${JSON.stringify(assessment?.careerGoals || [])}
`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.6, max_tokens: 2000 });
  return {
    recommendations: Array.isArray(data.recommendations)
      ? data.recommendations
      : fallback.recommendations,
    aiSummary: data.aiSummary || fallback.aiSummary,
  };
}

module.exports = { generateRecommendations };
