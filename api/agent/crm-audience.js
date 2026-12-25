import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackCrmAudience } from '../_lib/crmFallback.js';

const SYSTEM_PROMPT = `You are a Communications assistant in ONDC's MD & CEO's Office.
Given a plain-English audience request, a mailing type ("Quarterly Newsletter", "Official Letters", or "Event Invitations"), and the stakeholder directory:
1. Pick the matching contacts who are safe to email (Status = Active, valid email with "@", and NOT opted out).
2. Place matching contacts who have invalid emails, are Retired/Moved Role/Vacant Post, WhatsApp-only, or opted out into "heldBack" with a clear, plain reason.
3. Draft a concise, warm, executive cover email appropriate for ONDC's MD & CEO's Office.

WRITING STYLE RULES (STRICT):
- Write plain, direct, human prose in Indian/UK English.
- Never use em-dashes, hype words, or AI clichés (no "unlock", "harness", "seamlessly", "effortlessly", "elevate", "landscape", "delve", "quietly").

Return STRICT JSON:
{
  "summary": "1-2 plain sentences",
  "selectedIds": ["C001", "C004"],
  "heldBack": [
    { "id": "C001", "name": "Contact Name", "organisation": "Organisation Name", "email": "contact@organisation.example", "reason": "Asked not to receive event invitations." }
  ],
  "draftSubject": "Email subject line",
  "draftBody": "Plain-text email body ready to copy"
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt = '', contacts = [], mailingType = 'Quarterly Newsletter' } = req.body || {};
  const rl = checkRateLimit(req);
  if (!rl.allowed) {
    const fb = fallbackCrmAudience({ prompt, contacts, mailingType });
    return res.status(200).json({
      ...fb,
      engine: 'local-assistant',
      engineNote: `Rate limit reached (resets in ${rl.resetInSec}s); handled locally.`,
    });
  }

  const compact = contacts.slice(0, 150).map((c) => ({
    id: c.id,
    name: c.name,
    designation: c.designation,
    organisation: c.organisation,
    email: c.email,
    type: c.type,
    city: c.city,
    addedBy: c.addedBy,
    status: c.status,
    preferredChannel: c.preferredChannel,
    doNotInvite: Boolean(c.preferences?.doNotInvite),
  }));

  const userPrompt = `Mailing type: ${mailingType}
Request: "${prompt || `All active contacts suitable for ${mailingType}`}"

DIRECTORY:
${JSON.stringify(compact)}`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true });

  if (result.ok && result.data && Array.isArray(result.data.selectedIds)) {
    return res.status(200).json({
      summary: result.data.summary || 'Built your send list.',
      selectedIds: result.data.selectedIds,
      heldBack: Array.isArray(result.data.heldBack) ? result.data.heldBack : [],
      draftSubject: result.data.draftSubject || 'Update from ONDC MD & CEO Office',
      draftBody: result.data.draftBody || '',
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  const fb = fallbackCrmAudience({ prompt, contacts, mailingType });
  return res.status(200).json({
    ...fb,
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
