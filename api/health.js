import { getModelName, isGeminiConfigured } from './_lib/gemini.js';

export default async function handler(req, res) {
  return res.status(200).json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    model: getModelName(),
    mode: isGeminiConfigured() ? 'live-gemini' : 'smart-fallback',
    timestamp: new Date().toISOString(),
  });
}
