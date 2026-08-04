const { GEMINI_API_KEY, GEMINI_MODEL } = require('../config/env');

function parseJsonResponse(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return { explanation: text, confidence: null, evidence: [], preventiveActions: [] };
  try {
    return JSON.parse(match[0]);
  } catch {
    return { explanation: text, confidence: null, evidence: [], preventiveActions: [] };
  }
}

async function generateOperationalInsight({ summary, forecasts }) {
  if (!GEMINI_API_KEY) {
    const error = new Error('Gemini is not configured. Set GEMINI_API_KEY in the backend environment.');
    error.status = 503;
    throw error;
  }

  const operationalContext = JSON.stringify({ summary, forecasts });
  const prompt = `You are a decision-support assistant for an agriculture producer organisation. Use only this operational data: ${operationalContext}

Return valid JSON only with: explanation (a concise, evidence-based operational explanation), confidence (number from 0 to 1), evidence (array of short observable factors), preventiveActions (array of objects with action, expectedImpact, assumptions, constraints, requiresApproval true or false). Do not claim certainty, do not invent data, do not reveal hidden reasoning, and mark material actions as requiring approval.`;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error?.message || 'Gemini could not generate an operational insight.');
    error.status = response.status === 401 || response.status === 403 ? 502 : response.status;
    throw error;
  }
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
  if (!text) {
    const error = new Error('Gemini returned no usable content.');
    error.status = 502;
    throw error;
  }
  return { ...parseJsonResponse(text), modelVersion: GEMINI_MODEL, generatedAt: new Date().toISOString() };
}

module.exports = { generateOperationalInsight };
