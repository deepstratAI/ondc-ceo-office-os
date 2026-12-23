import { callGemini, checkRateLimit } from '../_lib/gemini.js';
import { fallbackChaserNudges, fallbackReplyParse } from '../_lib/fallback.js';

const NUDGE_SYSTEM_PROMPT = `You are a Program Manager assistant in ONDC's MD & CEO's Office.
Review the active tasks and pick the top 5-6 items that need a follow-up (Blocked, At Risk, Overdue, or stale without recent updates).
Draft short, polite, direct follow-up messages for each owner asking for status, revised target date if needed, and any help required to unblock.
Write in plain Indian/UK English without em-dashes or corporate clichés (no "seamlessly", "unlock", "quietly", "delve").
Return STRICT JSON:
{
  "scannedCount": number,
  "flaggedCount": number,
  "nudges": [
    {
      "taskId": "id",
      "title": "title",
      "owner": "owner",
      "vertical": "vertical",
      "bucket": "bucket",
      "urgency": "High|Medium",
      "channel": "Google Chat + Email|Email|WhatsApp + Email",
      "reason": "1-line factual reason why this needs follow-up",
      "draftMessage": "Direct, polite message (<55 words)"
    }
  ]
}`;

const REPLY_SYSTEM_PROMPT = `You are a Program Manager assistant in ONDC's MD & CEO's Office.
Given a tracker task and a short reply from the task owner, determine the tracker update needed.
If the owner says it now needs MD & CEO Vibhor Jain's sign-off or approval, route proposedBucket to "CEO", set proposedStatus to "Waiting on CEO", and set ceoActionNeeded to true.
Use plain, direct language with no em-dashes or AI buzzwords.
Return STRICT JSON:
{
  "taskId": "id",
  "proposedStatus": "Active|At Risk|Blocked|Waiting on CEO|Deprioritised|Obsolete|Completed",
  "proposedBucket": "Initiative Teams|MD & CEO Office|CEO",
  "proposedDueDate": "YYYY-MM-DD",
  "ceoActionNeeded": boolean,
  "unblockAsk": "Clear 1-line ask if blocked or waiting on CEO, else empty string",
  "summaryNote": "Plain summary of the owner's reply",
  "auditEntry": "Short factual audit log entry"
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mode = 'generate_nudges', tasks = [], task = null, replyText = '' } = req.body || {};
  const rl = checkRateLimit(req);

  if (mode === 'parse_reply') {
    if (!task || !replyText.trim()) {
      return res.status(400).json({ error: 'Both task and replyText are required.' });
    }
    if (!rl.allowed) {
      return res.status(200).json({
        ...fallbackReplyParse({ task, replyText }),
        engine: 'local-assistant',
        engineNote: 'Rate limit reached; parsed locally.',
      });
    }

    const userPrompt = `Today's date: ${new Date().toISOString().slice(0, 10)}
TASK:
${JSON.stringify(task, null, 2)}

OWNER REPLY:
"""
${replyText}
"""`;

    const result = await callGemini({ systemPrompt: REPLY_SYSTEM_PROMPT, userPrompt, expectJson: true });
    if (result.ok && result.data) {
      return res.status(200).json({
        ...result.data,
        engine: result.model,
        engineNote: 'Live Gemini',
      });
    }

    return res.status(200).json({
      ...fallbackReplyParse({ task, replyText }),
      engine: 'local-assistant',
      engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
    });
  }

  if (!rl.allowed) {
    return res.status(200).json({
      ...fallbackChaserNudges({ tasks }),
      engine: 'local-assistant',
      engineNote: 'Rate limit reached; generated locally.',
    });
  }

  const activeTasks = tasks
    .filter((t) => !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status))
    .slice(0, 35);

  const userPrompt = `Today's date: ${new Date().toISOString().slice(0, 10)}
ACTIVE TRACKER ITEMS:
${JSON.stringify(activeTasks, null, 2)}`;

  const result = await callGemini({ systemPrompt: NUDGE_SYSTEM_PROMPT, userPrompt, expectJson: true });
  if (result.ok && result.data && Array.isArray(result.data.nudges)) {
    return res.status(200).json({
      scannedCount: tasks.length,
      flaggedCount: result.data.flaggedCount ?? result.data.nudges.length,
      nudges: result.data.nudges,
      engine: result.model,
      engineNote: 'Live Gemini',
    });
  }

  return res.status(200).json({
    ...fallbackChaserNudges({ tasks }),
    engine: 'local-assistant',
    engineNote: result.reason === 'missing_key' ? 'Local assistant mode.' : `Local fallback (${result.reason}).`,
  });
}
