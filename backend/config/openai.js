/**
 * OpenAI client wrapper with graceful fallback.
 *
 * If OPENAI_API_KEY is missing or the API call fails, services should
 * use the `safeChatJSON` helper which returns a structured fallback
 * instead of throwing — keeping the app usable for demos.
 */
const OpenAI = require('openai');

const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

let client = null;
if (apiKey && apiKey.startsWith('sk-')) {
  try {
    client = new OpenAI({ apiKey });
  } catch (err) {
    console.warn('⚠️  Failed to initialize OpenAI client:', err.message);
  }
} else {
  console.warn('⚠️  OPENAI_API_KEY not set — AI features will use deterministic fallbacks.');
}

/**
 * Call chat completions and parse JSON output.
 * @param {Array} messages
 * @param {Object} fallback - returned when client unavailable or call fails
 * @param {Object} options
 */
async function safeChatJSON(messages, fallback, options = {}) {
  if (!client) {
    return { data: fallback, source: 'fallback', reason: 'no_api_key' };
  }
  try {
    const completion = await client.chat.completions.create({
      model,
      messages,
      response_format: { type: 'json_object' },
      temperature: options.temperature ?? 0.7,
      max_tokens: options.max_tokens ?? 2000,
    });
    const text = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(text);
    return { data: parsed, source: 'openai' };
  } catch (err) {
    console.warn('⚠️  OpenAI call failed, returning fallback:', err.message);
    return { data: fallback, source: 'fallback', reason: err.message };
  }
}

/**
 * Plain text chat (non-JSON) with fallback.
 */
async function safeChatText(messages, fallbackText, options = {}) {
  if (!client) {
    return { text: fallbackText, source: 'fallback', reason: 'no_api_key' };
  }
  try {
    const completion = await client.chat.completions.create({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.max_tokens ?? 1500,
    });
    const text = completion.choices[0]?.message?.content || fallbackText;
    return { text, source: 'openai' };
  } catch (err) {
    console.warn('⚠️  OpenAI call failed, returning fallback text:', err.message);
    return { text: fallbackText, source: 'fallback', reason: err.message };
  }
}

module.exports = { client, model, safeChatJSON, safeChatText };
