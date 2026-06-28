const { safeChatJSON } = require('../config/openai');

function fallbackQuestions(targetRole, difficulty) {
  return [
    {
      question: `Tell me about your background and why you're interested in becoming a ${targetRole}.`,
      type: 'hr',
      difficulty,
    },
    {
      question: `Explain a recent technical project you worked on and the challenges you faced.`,
      type: 'behavioral',
      difficulty,
    },
    {
      question: `How would you design a scalable system for a ${targetRole.toLowerCase()} use case with 1M daily active users?`,
      type: 'system-design',
      difficulty,
    },
    {
      question: `Walk me through how you would debug a production issue where users intermittently can't log in.`,
      type: 'scenario',
      difficulty,
    },
    {
      question: `What are the trade-offs between SQL and NoSQL databases? When would you pick each?`,
      type: 'technical',
      difficulty,
    },
    {
      question: `Describe a time you disagreed with a teammate. How did you handle it?`,
      type: 'behavioral',
      difficulty,
    },
    {
      question: `Implement (verbally) an algorithm to find the longest substring without repeating characters.`,
      type: 'technical',
      difficulty,
    },
    {
      question: `Where do you see yourself in 5 years as a ${targetRole}?`,
      type: 'hr',
      difficulty,
    },
  ];
}

async function generateQuestions({ targetRole, difficulty = 'medium', resume, assessment, skillGaps }) {
  const fallback = { questions: fallbackQuestions(targetRole, difficulty) };

  const messages = [
    {
      role: 'system',
      content:
        'You are an expert interview coach. Generate personalized interview questions. Respond with valid JSON only.',
    },
    {
      role: 'user',
      content: `Generate 8 interview questions for a candidate targeting "${targetRole}" at difficulty "${difficulty}". Mix question types: technical, behavioral, scenario, system-design, hr. Return JSON: {"questions": [{"question": "...", "type": "technical|behavioral|scenario|system-design|hr", "difficulty": "${difficulty}"}]}

Candidate context:
Skills: ${JSON.stringify(resume?.extractedSkills || [])}
Experience: ${JSON.stringify(resume?.extractedExperience || [])}
Assessment strengths: ${JSON.stringify(assessment?.strengths || [])}
Skill gaps: ${JSON.stringify(skillGaps || [])}`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.7, max_tokens: 1800 });
  return Array.isArray(data.questions) && data.questions.length
    ? data.questions
    : fallback.questions;
}

function fallbackFeedback(questions, answers) {
  return answers.map((a) => {
    const len = (a.answer || '').trim().length;
    const baseScore = Math.min(95, 40 + Math.floor(len / 10));
    return {
      questionIndex: a.questionIndex,
      technicalAccuracy: Math.min(100, baseScore + 2),
      communication: Math.min(100, baseScore),
      confidence: Math.min(100, baseScore - 2),
      completeness: Math.min(100, baseScore + 1),
      problemSolving: Math.min(100, baseScore),
      strengths: ['Provided a structured answer.', 'Showed willingness to engage with the question.'],
      weaknesses: ['Add more concrete examples.', 'Use the STAR method for behavioral answers.'],
      suggestions: [
        'Practice the STAR framework.',
        'Quantify your impact with metrics.',
        'Add a brief conclusion to wrap up each answer.',
      ],
    };
  });
}

async function evaluateAnswers({ questions, answers }) {
  const fallback = { feedback: fallbackFeedback(questions, answers) };

  const messages = [
    {
      role: 'system',
      content:
        'You are an expert interview evaluator. Score answers from 0-100 on multiple criteria. Respond with valid JSON only.',
    },
    {
      role: 'user',
      content: `Evaluate these interview answers. For each, return integer scores 0-100 for technicalAccuracy, communication, confidence, completeness, problemSolving, plus arrays strengths, weaknesses, suggestions.

Return JSON: {"feedback": [{"questionIndex": n, "technicalAccuracy": n, "communication": n, "confidence": n, "completeness": n, "problemSolving": n, "strengths": [...], "weaknesses": [...], "suggestions": [...]}]}

Questions and answers:
${JSON.stringify(
  answers.map((a) => ({
    questionIndex: a.questionIndex,
    question: questions[a.questionIndex]?.question,
    type: questions[a.questionIndex]?.type,
    answer: a.answer,
  }))
)}`,
    },
  ];

  const { data } = await safeChatJSON(messages, fallback, { temperature: 0.4, max_tokens: 2000 });
  const feedback = Array.isArray(data.feedback) && data.feedback.length ? data.feedback : fallback.feedback;

  // Compute overall score
  const total = feedback.reduce((sum, f) => {
    const avg =
      ((f.technicalAccuracy || 0) +
        (f.communication || 0) +
        (f.confidence || 0) +
        (f.completeness || 0) +
        (f.problemSolving || 0)) /
      5;
    return sum + avg;
  }, 0);
  const score = feedback.length ? Math.round(total / feedback.length) : 0;

  return { feedback, score };
}

module.exports = { generateQuestions, evaluateAnswers };
