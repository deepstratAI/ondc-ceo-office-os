import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackCrmIngest } from '../_lib/crmFallback.js';

const SYSTEM_PROMPT = `You are a careful Stakeholder Directory assistant in ONDC's MD & CEO's Office.
Your job is to read messy incoming contact spreadsheets, CSVs (including headerless or shifted-column files), or free-text meeting notes, compare them against the existing directory, and propose clean updates for human approval.

WRITING STYLE RULES (STRICT):
- Write plain, direct, human English (Indian/UK spelling: organisation, normalise, programme).
- Never use em-dashes, hype words, or AI clichés (no "unlock", "harness", "seamlessly", "effortlessly", "elevate", "landscape", "delve", "quietly").
- Avoid technical jargon. Write as a helpful colleague in the CEO's office.

MATCHING & DATA RULES:
1. Split multi-person cells (e.g. "Name A / Name B" or "Name A & Name B") into separate "add" actions.
2. Detect occupant turnover on shared role-based emails (e.g. md@org.example or director@org.example changing to a new person) and propose a "role_change" action.
3. Detect departures, job moves, and retirements in remarks or notes (e.g. "LEFT, now with [New Org]", "Retired; replacement is [Name]") -> mark the original person as "Moved Role" or "Retired" and add any named replacement as "Needs Email" if no email is given.
4. Detect communication opt-outs (e.g. "stop sending invites", "unsubscribe") -> propose an "opt_out" action setting preferences.doNotInvite = true and preferences.eventInvites = false.
5. Fix broken emails (missing "@") if a newer source has a valid email; flag broken or missing emails as status "Needs Email".
6. Merge obvious duplicates inside the same upload (spelling variants sharing an email, or the same person listed with both work and personal email).
7. Preserve dual-hat leaders who hold legitimate roles across two organisations, and never auto-merge different people who share the same name.
8. Standardise Type to one of: "Government", "Network Participant", "Board", "Investor", "Industry", "Media", "Academic".

Return STRICT JSON:
{
  "summary": "1-2 plain sentences summarising what was found",
  "actions": [
    {
      "actionType": "add|update|role_change|opt_out",
      "contactId": "existing contact id if updating, else null",
      "title": "Clear short headline (<90 chars)",
      "reason": "Plain explanation of why this change is suggested",
      "confidence": 0.94,
      "proposed": {
        "id": "existing id or omitted",
        "name": "Proper Case Name",
        "designation": "Role",
        "organisation": "Organisation",
        "email": "primary email or empty string",
        "secondaryEmails": [],
        "type": "Government|Network Participant|Board|Investor|Industry|Media|Academic",
        "city": "",
        "status": "Active|Moved Role|Retired|Vacant Post|Needs Email",
        "preferredChannel": "Email|WhatsApp",
        "addedBy": "Team name",
        "preferences": { "newsletter": true, "officialLetters": false, "eventInvites": true, "doNotInvite": false },
        "notes": "Helpful context or preference (e.g. do not call before 11)"
      }
    }
  ],
  "warnings": ["Plain-English notes about duplicates skipped or stale VIP entries spotted"]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rawText = '', fileName = '', teamSource = 'Team upload', existingContacts = [] } = req.body || {};
  if (!rawText || rawText.trim().length < 10) {
    return res.status(400).json({ error: 'Please upload a file or paste contact notes first.' });
  }

  const rl = checkRateLimit(req);
  if (!rl.allowed) {
    const fb = fallbackCrmIngest({ rawText, fileName, teamSource, existingContacts });
    return res.status(200).json({
      ...fb,
      engine: 'local-assistant',
      engineNote: `Rate limit reached (resets in ${rl.resetInSec}s); handled locally.`,
    });
  }

  const compactExisting = existingContacts.slice(0, 120).map((c) => ({
    id: c.id,
    name: c.name,
    designation: c.designation,
    organisation: c.organisation,
    email: c.email,
    type: c.type,
    status: c.status,
  }));

  const userPrompt = `Uploaded file: ${fileName || 'Pasted notes'}
Team source: ${teamSource}

EXISTING DIRECTORY (summary):
${JSON.stringify(compactExisting)}

INCOMING CONTENT TO PARSE:
---
${rawText.slice(0, 14000)}
---`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true });

  if (result.ok && result.data && Array.isArray(result.data.actions)) {
    return res.status(200).json({
      summary: result.data.summary || 'Reviewed the uploaded contacts.',
      actions: result.data.actions,
      warnings: Array.isArray(result.data.warnings) ? result.data.warnings : [],
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  const fb = fallbackCrmIngest({ rawText, fileName, teamSource, existingContacts });
  return res.status(200).json({
    ...fb,
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
