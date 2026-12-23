import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackRiskRadar } from '../_lib/fallback.js';

const SYSTEM_PROMPT = `You are a Program Manager assistant in ONDC's MD & CEO's Office checking cross-team delivery risk.
Inspect the tasks and flag:
1. Cross-vertical dependency delays (where an upstream blocked or at-risk item threatens a downstream milestone).
2. Pending CEO approvals due soon that are holding up team execution.
3. High-priority (P0) items with no status update for 6+ days.

Write in plain, direct Indian/UK English. No em-dashes, no dramatic filler ("massive", "quietly", "seamlessly", "unlock").
Return STRICT JSON:
{
  "overallHealth": "Short factual status e.g. Needs Attention (2 Critical Items)",
  "totalRisks": number,
  "risks": [
    {
      "severity": "Critical|High|Medium",
      "category": "Dependency Delay|CEO Decision Due|Stale Priority|Ministry Risk",
      "affectedTaskIds": ["ID1", "ID2"],
      "headline": "Plain factual headline (<100 chars)",
      "detail": "Specific explanation citing task IDs, owners, and target dates",
      "recommendedAction": "Concrete next step for the MD & CEO's Office"
    }
  ]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { tasks = [] } = req.body || {};
  const rl = checkRateLimit(req);

  if (!rl.allowed) {
    return res.status(200).json({
      ...fallbackRiskRadar({ tasks }),
      engine: 'local-assistant',
      engineNote: 'Rate limit reached; analysed locally.',
    });
  }

  const userPrompt = `Today's date: ${new Date().toISOString().slice(0, 10)}
PORTFOLIO TASKS WITH DEPENDENCIES:
${JSON.stringify(tasks.slice(0, 45), null, 2)}`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true });
  if (result.ok && result.data && Array.isArray(result.data.risks)) {
    return res.status(200).json({
      overallHealth: result.data.overallHealth || 'Review Complete',
      totalRisks: result.data.totalRisks ?? result.data.risks.length,
      risks: result.data.risks,
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  return res.status(200).json({
    ...fallbackRiskRadar({ tasks }),
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
