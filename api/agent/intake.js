import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackIntake } from '../_lib/fallback.js';

const SYSTEM_PROMPT = `You are a Program Manager assistant in ONDC's MD & CEO's Office.
Convert raw notes from reviews, ministry meetings (DPIIT, MoT, DGFT), partner roundtables, or chat threads into structured tracker updates.

WRITING STYLE RULES (STRICT):
- Write plain, direct, human prose in Indian/UK English (analyse, organise, programme, ₹).
- Never use em-dashes, hype words, or AI clichés (no "unlock", "harness", "seamlessly", "effortlessly", "elevate", "landscape", "delve", "quietly").
- Keep titles concise and action-oriented.

CLASSIFICATION RULES:
1. Assign every task to exactly ONE ownership lane:
   - "Initiative Teams" (deliverables owned by vertical teams that the Office follows up on to closure)
   - "MD & CEO Office" (board decks, ministry briefs, parliamentary questions, newsletters, audits)
   - "CEO" (approvals, meetings, or strategic inputs needed specifically from MD & CEO Vibhor Jain)
2. Vertical must be one of: "Retail", "Logistics", "Transit & Tourism", "Financial Services", "Tech & Trust Stack".
3. Status must be one of: "Active", "At Risk", "Blocked", "Waiting on CEO", "Deprioritised", "Obsolete", "Completed".
4. Priority Churn: If the notes delay, deprioritise, park, drop, unblock, or close an EXISTING task in existingTasks, return it in "taskUpdates" using its exact taskId instead of creating a duplicate.

Return STRICT JSON:
{
  "summary": "1-2 plain sentences summarising what was found",
  "newTasks": [
    {
      "title": "Action-oriented title (<95 chars)",
      "vertical": "Retail|Logistics|Transit & Tourism|Financial Services|Tech & Trust Stack",
      "initiative": "Specific ONDC initiative name",
      "bucket": "Initiative Teams|MD & CEO Office|CEO",
      "owner": "Named person or team",
      "priority": "P0|P1|P2",
      "status": "Active|At Risk|Blocked|Waiting on CEO",
      "source": "Internal Review|Ministry Meeting|Industry Stakeholder|Ad Hoc Discussion",
      "dueDate": "YYYY-MM-DD",
      "ceoActionType": "Approval|Meeting|Strategic Input|null",
      "unblockAsk": "Specific ask if blocked or awaiting CEO, else empty string",
      "notes": "Brief context from the source notes",
      "confidence": 0.92
    }
  ],
  "taskUpdates": [
    {
      "taskId": "exact existing task id",
      "existingTitle": "existing title",
      "changeType": "Deprioritise|Mark Obsolete|Timeline Slip|Flag Blocked|Close Task|Update",
      "proposedStatus": "Active|At Risk|Blocked|Waiting on CEO|Deprioritised|Obsolete|Completed",
      "proposedDueDate": "YYYY-MM-DD",
      "rationale": "Exact reason from the notes",
      "confidence": 0.9
    }
  ]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rawText = '', source = '', existingTasks = [] } = req.body || {};
  if (!rawText || rawText.trim().length < 15) {
    return res.status(400).json({ error: 'Please paste at least a couple of sentences of meeting notes.' });
  }

  const rl = checkRateLimit(req);
  if (!rl.allowed) {
    const fallback = fallbackIntake({ rawText, source, existingTasks });
    return res.status(200).json({
      ...fallback,
      engine: 'local-assistant',
      engineNote: `Rate limit reached (resets in ${rl.resetInSec}s); handled locally.`,
    });
  }

  const compactExisting = existingTasks.slice(0, 40).map((t) => ({
    id: t.id,
    title: t.title,
    vertical: t.vertical,
    bucket: t.bucket,
    status: t.status,
    dueDate: t.dueDate,
    owner: t.owner,
  }));

  const userPrompt = `Today's date: ${new Date().toISOString().slice(0, 10)}
Source hint: ${source || 'Infer from notes'}

EXISTING TRACKER TASKS:
${JSON.stringify(compactExisting, null, 2)}

RAW NOTES TO PARSE:
"""
${rawText}
"""`;

  const result = await callGemini({ systemPrompt: SYSTEM_PROMPT, userPrompt, expectJson: true });

  if (result.ok && result.data) {
    return res.status(200).json({
      summary: result.data.summary || 'Extracted action items and updates.',
      newTasks: Array.isArray(result.data.newTasks) ? result.data.newTasks : [],
      taskUpdates: Array.isArray(result.data.taskUpdates) ? result.data.taskUpdates : [],
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  const fallback = fallbackIntake({ rawText, source, existingTasks });
  return res.status(200).json({
    ...fallback,
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
