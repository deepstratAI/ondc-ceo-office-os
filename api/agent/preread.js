import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackPreread } from '../_lib/fallback.js';

const SYSTEM_PROMPT = `You are a Program Manager in ONDC's MD & CEO's Office preparing the Weekly Leadership Review Brief for MD & CEO Vibhor Jain and vertical heads.
Write in plain, direct Indian/UK English (analyse, organise, programme, ₹).
STRICT ANTI-SLOP RULES:
- Never use em-dashes, markdown hashes, or buzzwords ("unlock", "harness", "seamlessly", "effortlessly", "quietly", "massive", "landscape", "delve").
- State facts, dates, owners, and concrete asks plainly.

Return STRICT JSON matching this exact schema (used directly to render an executive screen preview and downloadable PDF):
{
  "title": "MD & CEO Weekly Leadership Review Brief",
  "scope": "All Verticals or selected vertical name",
  "generatedDate": "YYYY-MM-DD",
  "executiveSummary": "2-3 plain, direct sentences summarising where the portfolio stands this week and what needs immediate attention.",
  "metrics": {
    "total": number,
    "active": number,
    "blockedOrRisk": number,
    "ceoPending": number,
    "officeActive": number,
    "completed": number,
    "churned": number
  },
  "ceoDecisions": [
    {
      "id": "task id",
      "title": "task title",
      "vertical": "vertical",
      "actionType": "Approval|Meeting|Strategic Input",
      "dueDate": "YYYY-MM-DD",
      "context": "1 concise sentence of context",
      "decisionAsk": "Exact decision or sign-off required"
    }
  ],
  "escalations": [
    {
      "id": "task id",
      "title": "task title",
      "vertical": "vertical",
      "owner": "owner",
      "status": "Blocked|At Risk",
      "priority": "P0|P1|P2",
      "dueDate": "YYYY-MM-DD",
      "unblockAsk": "Specific action needed to clear the blocker"
    }
  ],
  "officeHighlights": [
    {
      "id": "task id",
      "title": "task title",
      "status": "status",
      "dueDate": "YYYY-MM-DD",
      "source": "source"
    }
  ],
  "priorityChurn": [
    {
      "id": "task id",
      "title": "task title",
      "status": "Deprioritised|Obsolete",
      "vertical": "vertical",
      "reason": "Brief rationale from notes or audit log"
    }
  ],
  "agenda": [
    {
      "slot": "00-10 min",
      "topic": "Short agenda item",
      "goal": "Concrete outcome expected"
    }
  ]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { tasks = [], focusVertical = 'All Verticals' } = req.body || {};
  const rl = checkRateLimit(req);

  if (!rl.allowed) {
    return res.status(200).json({
      ...fallbackPreread({ tasks, focusVertical }),
      engine: 'local-assistant',
      engineNote: 'Rate limit reached; compiled locally.',
    });
  }

  const scoped = focusVertical === 'All Verticals' ? tasks : tasks.filter((t) => t.vertical === focusVertical);
  const userPrompt = `Today's date: ${new Date().toISOString().slice(0, 10)}
Focus Scope: ${focusVertical}
TRACKER DATA:
${JSON.stringify(scoped.slice(0, 45), null, 2)}`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true, temperature: 0.2 });
  if (result.ok && result.data && result.data.executiveSummary) {
    return res.status(200).json({
      brief: result.data,
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  return res.status(200).json({
    ...fallbackPreread({ tasks, focusVertical }),
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
