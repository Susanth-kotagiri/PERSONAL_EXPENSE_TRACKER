const OpenAI = require('openai');

function client() {
  if (!process.env.AI_API_KEY) {
    const error = new Error('AI API key is not configured');
    error.statusCode = 503;
    throw error;
  }
  const options = { apiKey: process.env.AI_API_KEY };
  if (process.env.AI_API_BASE_URL) options.baseURL = process.env.AI_API_BASE_URL;
  return new OpenAI(options);
}

function outputJson(text) {
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return { insight: text, disclaimer: 'Generated financial insights are informational, not guaranteed advice.' };
  }
}

async function generate(prompt) {
  const ai = client();
  const response = await ai.chat.completions.create({
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    temperature: 0.3,
    messages: [
      { role: 'system', content: 'You are a financial data assistant. Use only the supplied user data. Be practical, concise, and clearly state that insights are informational and not guaranteed financial advice. Return valid JSON when requested.' },
      { role: 'user', content: prompt }
    ]
  });
  return response.choices[0]?.message?.content || '';
}

exports.analyzeSpending = async data => {
  const text = await generate(`Analyze this user's spending data and identify patterns and unusual spending. Return JSON with keys: summary, patterns, unusualTransactions, recommendations. Data: ${JSON.stringify(data)}`);
  return outputJson(text);
};

exports.monthlySummary = async data => {
  const text = await generate(`Generate a natural-language monthly financial summary from this data. Return JSON with keys: summary, income, expenses, savings, spendingHabits. Data: ${JSON.stringify(data)}`);
  return outputJson(text);
};

exports.recommendations = async data => {
  const text = await generate(`Provide personalized, practical budget and expense recommendations based only on this data. Return JSON with keys: recommendations, categoryBudgets, savingsStrategy. Data: ${JSON.stringify(data)}`);
  return outputJson(text);
};

exports.chat = async (question, data) => {
  const text = await generate(`Answer this financial question using only the supplied financial data: "${question}". Return JSON with keys: answer, supportingData, disclaimer. Data: ${JSON.stringify(data)}`);
  return outputJson(text);
};
