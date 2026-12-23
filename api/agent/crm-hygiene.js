import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackCrmHygiene } from '../_lib/crmFallback.js';

const SYSTEM_PROMPT = `You are a Data Quality assistant for ONDC's MD & CEO's Office.
Audit the provided stakeholder contacts and return clear, practical fixes plus short verification messages grouped by internal team.

WRITING STYLE RULES (STRICT):
- Write plain, direct, human English (Indian/UK spelling).
- Never use em-dashes, hype words, or AI clichés (no "unlock", "harness", "seamlessly", "effortlessly", "elevate", "landscape", "delve", "quietly").
- Avoid technical jargon.

Check for:
1. Broken emails (missing "@") or multiple emails packed into one cell.
2. Missing person names (generic inbox only).
3. Wrong stakeholder types (e.g. a private logistics or cold-chain company tagged as Government).
4. Inconsistent type labels (Govt, govt., NP, VC, media, Board member).
5. Expired or vacant roles (e.g. "till Sep 2025").
6. Same person listed twice with two legitimate roles (recommend combining while keeping both roles).
7. Same name with different emails in the same city (flag for human check; do not auto-merge).

Return STRICT JSON:
{
  "summary": "1-2 plain sentences",
  "issues": [
    {
      "id": "unique-id",
      "contactId": "C001",
      "mergeTargetId": "optional second id if combining dual-hat roles",
      "severity": "High|Medium|Low",
      "category": "Broken Email|Multiple Emails in One Cell|Missing Person Name|Wrong Stakeholder Type|Inconsistent Label|Role Change / Vacant Post|Person With Two Roles|Possible Duplicate (Check First)",
      "title": "Short plain title",
      "detail": "1 sentence explaining why it matters",
      "autoFixLabel": "Short button label if safe to fix in 1 click, else null",
      "fixPatch": {}
    }
  ],
  "followUpMessages": [
    {
      "team": "Team name",
      "itemCount": 2,
      "message": "Short polite message the CEO's Office can paste into WhatsApp or email"
    }
  ]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { contacts = [] } = req.body || {};
  const rl = checkRateLimit(req);
  if (!rl.allowed) {
    const fb = fallbackCrmHygiene({ contacts });
    return res.status(200).json({
      ...fb,
      engine: 'local-assistant',
      engineNote: `Rate limit reached (resets in ${rl.resetInSec}s); handled locally.`,
    });
  }

  const compact = contacts.slice(0, 120).map((c) => ({
    id: c.id,
    name: c.name,
    designation: c.designation,
    organisation: c.organisation,
    email: c.email,
    type: c.type,
    rawType: c.rawType,
    city: c.city,
    addedBy: c.addedBy,
    lastUpdated: c.lastUpdated,
    status: c.status,
  }));

  const userPrompt = `Audit these ${compact.length} ONDC stakeholder contacts and generate practical fixes and team verification messages:\n${JSON.stringify(compact)}`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true });

  if (result.ok && result.data && Array.isArray(result.data.issues)) {
    return res.status(200).json({
      summary: result.data.summary || 'Completed directory health check.',
      issues: result.data.issues,
      followUpMessages: Array.isArray(result.data.followUpMessages) ? result.data.followUpMessages : [],
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  const fb = fallbackCrmHygiene({ contacts });
  return res.status(200).json({
    ...fb,
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
