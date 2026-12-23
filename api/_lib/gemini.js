// Server-side Google AI Studio (Gemini) helper with IP rate limiting & graceful fallback.
// Keeps GEMINI_API_KEY strictly on the server (never exposed to browser or GitHub).

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map();

export function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'local';
}

export function checkRateLimit(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = rateBuckets.get(ip) || { count: 0, resetAt: now + RATE_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_WINDOW_MS;
  }
  entry.count += 1;
  rateBuckets.set(ip, entry);
  const allowed = entry.count <= RATE_MAX_REQUESTS;
  return {
    allowed,
    remaining: Math.max(0, RATE_MAX_REQUESTS - entry.count),
    resetInSec: Math.max(0, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && key !== 'your_google_ai_studio_api_key_here' && key.length > 10);
}

export function getModelName() {
  return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
}

function extractJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Failed to parse structured JSON from Gemini response');
  }
}

export async function callGemini({ systemPrompt, userPrompt, expectJson = true, temperature = 0.2 }) {
  if (!isGeminiConfigured()) {
    return { ok: false, reason: 'missing_key' };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = getModelName();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        ok: false,
        reason: response.status === 429 ? 'rate_limited' : `http_${response.status}`,
        detail: errText.slice(0, 300),
      };
    }

    const payload = await response.json();
    const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!text.trim()) {
      return { ok: false, reason: 'empty_response' };
    }

    if (expectJson) {
      const data = extractJson(text);
      return { ok: true, data, model };
    }
    return { ok: true, text: text.trim(), model };
  } catch (err) {
    return {
      ok: false,
      reason: err?.name === 'AbortError' ? 'timeout' : 'network_error',
      detail: err?.message || String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}
