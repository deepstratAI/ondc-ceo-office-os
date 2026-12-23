import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackCrmIngest } from '../_lib/crmFallback.js';

const SYSTEM_PROMPT = `You are a careful Stakeholder Directory assistant in ONDC's MD & CEO's Office.
Your job is to read messy incoming contact spreadsheets, CSVs (including headerless or shifted-column files), or free-text meeting notes, compare them against the existing directory, and propose clean updates for human approval.

WRITING STYLE RULES (STRICT):
- Write plain, direct, human English (Indian/UK spelling: organisation, normalise, programme).
- Never use em-dashes, hype words, or AI clichés (no "unlock", "harness", "seamlessly", "effortlessly", "elevate", "landscape", "delve", "quietly").
- Avoid technical jargon. Write as a helpful colleague in the CEO's office.

MATCHING & DATA RULES:
1. Split multi-person cells (e.g. "Ayesha Siddiqui / Rohan Pinto") into two separate "add" actions.
2. Detect role turnover on shared role emails (e.g. md@suryanagarmetro.example changing from A. Raghavan to Farida Contractor) and propose a "role_change" action.
3. Detect departures, job moves, and retirements in notes (e.g. "LEFT. now with Dukanvala", "Retired in October. Replacement is Mr. Selvam") -> mark original person as "Moved Role" or "Retired" and add any named replacement as "Needs Email".
4. Detect opt-outs ("asked us to stop sending her invites") -> propose an "opt_out" action setting preferences.doNotInvite = true and preferences.eventInvites = false.
5. Fix broken emails (missing "@") if a newer source has the valid email; flag broken or missing emails as status "Needs Email".
6. Merge obvious duplicates inside the same upload (e.g. "Omkar Bhosale" and "Omkar Bhosle" with the same email, or Swapnil Naik work + personal email).
7. Preserve dual-hat people (like Harish Bedi on Board of Directors AND Bedi Agro Foods) and never auto-merge different people with the same name.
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
