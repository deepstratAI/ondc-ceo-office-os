// High-precision deterministic fallback engine for all 4 ONDC PMO AI Agents.
// Ensures 100% functional testing even without a Gemini key or during free-tier RPM spikes.

const VERTICAL_KEYWORDS = [
  { vertical: 'Retail', terms: ['digidukaan', 'kirana', 'amazing india', 'fpo', 'export', 'dgft', 'fmcg', 'hul', 'itc', 'colgate', 'digibazaar', 'retail', 'swadeshi', 'd2c'] },
  { vertical: 'Logistics', terms: ['logistics', 'odp', 'fleetconnect', 'fleet', 'fifo', 'india post', 'warehouse', 'hub', 'delivery', 'lsp', 'shiprocket', 'elasticrun', 'instamart', 'flipkart minutes'] },
  { vertical: 'Transit & Tourism', terms: ['metro', 'transit', 'bus', 'bmrcl', 'up metro', 'osrtc', 'best', 'tourism', 'ndts', 'museum', 'asi', 'homestay', 'bharat taxi', 'commute'] },
  { vertical: 'Financial Services', terms: ['credit', 'loan', 'mutual fund', 'sip', 'amc', 'insurance', 'hdfc', 'bajaj', 'fixed deposit', 'redemption', 'invest', 'sachet', 'lsp audit', 'financial'] },
  { vertical: 'Tech & Trust Stack', terms: ['digicatalog', 'verifiable credential', 'trust stack', 'vyapar lm', 'registry', 'protocol', 'gateway', 'ondc care', 'igm', 'payment assurance', 'workbench', 'ai'] },
];

const OWNER_MAP = [
  { pattern: /\bayush\b/i, owner: 'Ayush Agarwal (Retail — DigiDukaan)' },
  { pattern: /\bpraveen\b/i, owner: 'Praveen Choudhary (Amazing India)' },
  { pattern: /\bstuti\b/i, owner: 'Stuti Pansari (Hyperlocal Logistics)' },
  { pattern: /\bmegha\b/i, owner: 'Megha Bansal (Intercity Logistics)' },
  { pattern: /\bsreenivas\b/i, owner: 'Sreenivas Bandari (Public Transport)' },
  { pattern: /\bkarthick\b/i, owner: 'Karthick Prabu (Mobility & Tourism)' },
  { pattern: /\bhrushi|hrushikesh\b/i, owner: 'Hrushikesh Mehta (CBO — Financial Services)' },
  { pattern: /\bantriksh\b/i, owner: 'Antriksh Parmar (Credit)' },
  { pattern: /\bmohit\b/i, owner: 'Mohit Monga (Insurance)' },
  { pattern: /\butkarsh\b/i, owner: 'Utkarsh Goswami (Strategic Partnerships)' },
  { pattern: /\bmanoj\b/i, owner: 'Manoj Thakur (CTO)' },
  { pattern: /\brohit\b/i, owner: 'Rohit Lohia (COO)' },
  { pattern: /\bvibhor\b|\bceo\b/i, owner: 'Vibhor Jain (MD & CEO)' },
];

function detectVertical(text) {
  const lower = text.toLowerCase();
  let best = { vertical: 'Retail', score: 0 };
  for (const v of VERTICAL_KEYWORDS) {
    let score = 0;
    for (const term of v.terms) {
      if (lower.includes(term)) score += 1;
    }
    if (score > best.score) best = { vertical: v.vertical, score };
  }
  return best.vertical;
}

function detectOwner(text, bucket) {
  for (const m of OWNER_MAP) {
    if (m.pattern.test(text)) return m.owner;
  }
  if (bucket === 'CEO') return 'Vibhor Jain (MD & CEO)';
  if (bucket === 'MD & CEO Office') return "Program Manager (MD & CEO's Office)";
  return 'Vertical Lead (Unassigned)';
}

function detectBucket(text) {
  const lower = text.toLowerCase();
  if (/\b(ceo|vibhor)\b/.test(lower) && /(approv|sign[- ]?off|chair|meet|decision|call with|input|budget|clearance)/i.test(lower)) {
    return 'CEO';
  }
  if (/(ceo'?s office|md office|parliament|board deck|pre-read|ministry brief|newsletter|tracker|circulate|draft note|briefing|pmo)/i.test(lower)) {
    return 'MD & CEO Office';
  }
  return 'Initiative Teams';
}

function detectDueDate(text) {
  const isoMatch = text.match(/\b(202[6-7]-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];
  const d = new Date();
  if (/urgent|asap|tomorrow|48h|eod/i.test(text)) d.setDate(d.getDate() + 2);
  else if (/next week|friday|7 days/i.test(text)) d.setDate(d.getDate() + 7);
  else if (/month|q3|q4|quarter/i.test(text)) d.setDate(d.getDate() + 21);
  else d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
}

function detectSource(text, explicitSource) {
  if (explicitSource) return explicitSource;
  const lower = text.toLowerCase();
  if (/(dpiit|ministry|minister|dgft|secretary|parliament)/i.test(lower)) return 'Ministry Meeting';
  if (/(whatsapp|slack|ping|quick chat|ad hoc|call)/i.test(lower)) return 'Ad Hoc Discussion';
  if (/(hul|itc|fmcg|roundtable|partner|bank|hdfc|paytm|swiggy|flipkart)/i.test(lower)) return 'Industry Stakeholder';
  return 'Internal Review';
}

export function fallbackIntake({ rawText, source, existingTasks = [] }) {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter((l) => l.length > 18);

  const detectedSource = detectSource(rawText, source);
  const newTasks = [];
  const taskUpdates = [];

  for (const line of lines) {
    const lower = line.toLowerCase();

    // Check if line references an existing task for status/priority change
    const matchedExisting = existingTasks.find((t) => {
      const idMatch = t.id && lower.includes(t.id.toLowerCase());
      const titleTokens = t.title
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 4);
      const overlap = titleTokens.filter((w) => lower.includes(w)).length;
      return idMatch || overlap >= 3;
    });

    if (matchedExisting && /(depriorit|park|pause|drop|no longer|obsolete|cancel|push|delay|move deadline|blocked|complete|done|closed)/i.test(lower)) {
      let proposedStatus = matchedExisting.status;
      let changeType = 'Update';
      if (/(no longer|obsolete|drop|cancel)/i.test(lower)) {
        proposedStatus = 'Obsolete';
        changeType = 'Mark Obsolete';
      } else if (/(depriorit|park|pause|hold|defer)/i.test(lower)) {
        proposedStatus = 'Deprioritised';
        changeType = 'Deprioritise';
      } else if (/(blocked|stuck|escalat)/i.test(lower)) {
        proposedStatus = 'Blocked';
        changeType = 'Flag Blocked';
      } else if (/(complete|done|closed|signed off)/i.test(lower)) {
        proposedStatus = 'Completed';
        changeType = 'Close Task';
      } else if (/(delay|push|slip)/i.test(lower)) {
        proposedStatus = 'At Risk';
        changeType = 'Timeline Slip';
      }

      taskUpdates.push({
        taskId: matchedExisting.id,
        existingTitle: matchedExisting.title,
        changeType,
        proposedStatus,
        proposedDueDate: /(push|delay|move)/i.test(lower) ? detectDueDate(line) : matchedExisting.dueDate,
        rationale: line.slice(0, 180),
        confidence: 0.88,
      });
      continue;
    }

    // Filter out pure context lines without action verbs
    if (!/(need|must|should|prepare|draft|follow|launch|onboard|approv|sign|review|escalat|coordinate|finalize|submit|align|schedule|share|audit|integrate|close|track|build|send)/i.test(lower)) {
      continue;
    }

    const bucket = detectBucket(line);
    const vertical = detectVertical(line);
    const owner = detectOwner(line, bucket);
    const priority = /(p0|urgent|critical|minister|board|ceo|immediate|blocker|asap)/i.test(lower) ? 'P0' : /(p2|low|later|optional)/i.test(lower) ? 'P2' : 'P1';
    const status = bucket === 'CEO' ? 'Waiting on CEO' : /(blocked|stuck)/i.test(lower) ? 'Blocked' : 'Active';

    newTasks.push({
      title: line.length > 96 ? `${line.slice(0, 93)}...` : line,
      vertical,
      initiative: `${vertical} Priority Stream`,
      bucket,
      owner,
      priority,
      status,
      source: detectedSource,
      dueDate: detectDueDate(line),
      ceoActionType: bucket === 'CEO' ? (/(approv|sign|budget)/i.test(lower) ? 'Approval' : /(meet|chair|call)/i.test(lower) ? 'Meeting' : 'Strategic Input') : null,
      unblockAsk: status === 'Blocked' ? 'Escalate dependency resolution in weekly leadership review.' : '',
      notes: `Auto-extracted from ${detectedSource}: "${line}"`,
      confidence: 0.84,
    });
  }

  return {
    summary: `Parsed ${lines.length} discussion lines from ${detectedSource}: identified ${newTasks.length} new actionable items across buckets and ${taskUpdates.length} priority/status updates to existing tasks.`,
    newTasks: newTasks.slice(0, 8),
    taskUpdates: taskUpdates.slice(0, 6),
  };
}

export function fallbackChaserNudges({ tasks = [] }) {
  const today = new Date();
  const candidates = tasks.filter((t) => {
    if (['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)) return false;
    const updated = new Date(t.lastUpdated || t.dueDate);
    const staleDays = Math.floor((today - updated) / (1000 * 60 * 60 * 24));
    const overdue = new Date(t.dueDate) < today;
    return t.status === 'Blocked' || t.status === 'At Risk' || overdue || staleDays >= 5;
  });

  const nudges = candidates.slice(0, 6).map((t) => {
    const overdue = new Date(t.dueDate) < today;
    const urgency = t.priority === 'P0' || t.status === 'Blocked' ? 'High' : 'Medium';
    const firstName = (t.owner || 'Team').split(' ')[0];
    return {
      taskId: t.id,
      title: t.title,
      owner: t.owner,
      vertical: t.vertical,
      bucket: t.bucket,
      urgency,
      channel: urgency === 'High' ? 'Google Chat + Email' : 'Email',
      reason:
        t.status === 'Blocked'
          ? `Blocked — needs resolution: ${t.unblockAsk || 'Cross-team sign-off'}`
          : overdue
            ? `Past target date (${t.dueDate})`
            : `No status update logged since ${t.lastUpdated}`,
      draftMessage: `Hi ${firstName}, quick check-in from the MD & CEO's Office ahead of our weekly review on "${t.title}" (${t.id}, target ${t.dueDate}). Current tracker status is ${t.status}.${t.unblockAsk ? ` Specifically checking if we can help unblock: ${t.unblockAsk}` : ''} Could you reply with (1) current % progress, (2) revised ETA if slipping, and (3) any support or CEO decision needed? Thanks!`,
    };
  });

  return {
    scannedCount: tasks.length,
    flaggedCount: candidates.length,
    nudges,
  };
}

export function fallbackReplyParse({ task, replyText }) {
  const lower = (replyText || '').toLowerCase();
  let proposedStatus = task.status;
  let proposedBucket = task.bucket;
  let ceoActionNeeded = false;
  let unblockAsk = task.unblockAsk || '';
  let proposedDueDate = task.dueDate;

  if (/(completed|done|live|closed|shipped|finished|went live)/i.test(lower)) {
    proposedStatus = 'Completed';
    unblockAsk = '';
  } else if (/(waiting on ceo|need vibhor|ceo approval|ceo sign[- ]?off|needs md)/i.test(lower)) {
    proposedStatus = 'Waiting on CEO';
    proposedBucket = 'CEO';
    ceoActionNeeded = true;
    unblockAsk = 'Requires MD & CEO approval / sign-off based on owner update.';
  } else if (/(depriorit|park|on hold|pause)/i.test(lower)) {
    proposedStatus = 'Deprioritised';
  } else if (/(obsolete|no longer needed|cancel|dropped)/i.test(lower)) {
    proposedStatus = 'Obsolete';
  } else if (/(blocked|stuck|waiting on|pending from|legal|dependency)/i.test(lower)) {
    proposedStatus = 'Blocked';
    unblockAsk = replyText.slice(0, 180);
  } else if (/(delay|slip|push|next week|extend|risk)/i.test(lower)) {
    proposedStatus = 'At Risk';
    proposedDueDate = detectDueDate(replyText);
  } else {
    proposedStatus = 'Active';
  }

  return {
    taskId: task.id,
    proposedStatus,
    proposedBucket,
    proposedDueDate,
    ceoActionNeeded,
    unblockAsk,
    summaryNote: `Owner update parsed: "${replyText.trim()}" → recommending status change from ${task.status} to ${proposedStatus}.`,
    auditEntry: `Chaser Agent parsed owner reply: status ${task.status} → ${proposedStatus}${proposedBucket !== task.bucket ? `, routed to ${proposedBucket}` : ''}.`,
  };
}

export function fallbackRiskRadar({ tasks = [] }) {
  const today = new Date();
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const risks = [];

  for (const t of tasks) {
    if (['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)) continue;

    // Cross-vertical dependency cascade check
    const deps = t.dependencies || [];
    for (const depId of deps) {
      const upstream = byId[depId];
      if (upstream && ['Blocked', 'At Risk', 'Waiting on CEO'].includes(upstream.status)) {
        risks.push({
          severity: t.priority === 'P0' || upstream.status === 'Blocked' ? 'Critical' : 'High',
          category: 'Dependency Cascade',
          affectedTaskIds: [upstream.id, t.id],
          headline: `${t.vertical} (${t.id}) exposed to ${upstream.status} upstream task in ${upstream.vertical} (${upstream.id})`,
          detail: `"${t.title}" depends on "${upstream.title}" which is currently ${upstream.status} (due ${upstream.dueDate}).`,
          recommendedAction: `Jointly escalate ${upstream.owner} and ${t.owner} in this week's review; unlock ${upstream.unblockAsk || 'upstream sign-off'} first.`,
        });
      }
    }

    // CEO Bottleneck check
    if (t.bucket === 'CEO' && ['Waiting on CEO', 'Blocked', 'At Risk'].includes(t.status)) {
      const daysLeft = Math.ceil((new Date(t.dueDate) - today) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 5) {
        risks.push({
          severity: daysLeft <= 2 ? 'Critical' : 'High',
          category: 'CEO Bottleneck',
          affectedTaskIds: [t.id],
          headline: `CEO ${t.ceoActionType || 'Decision'} due in ${daysLeft <= 0 ? 'OVERDUE' : `${daysLeft}d`}: ${t.title}`,
          detail: `Blocking downstream execution in ${t.vertical}. Owner: ${t.owner}.`,
          recommendedAction: `Slot 5-minute decision brief at top of MD & CEO's morning huddle with 1-page recommendation.`,
        });
      }
    }

    // Stale P0 check
    const staleDays = Math.floor((today - new Date(t.lastUpdated || t.dueDate)) / (1000 * 60 * 60 * 24));
    if (t.priority === 'P0' && staleDays >= 6) {
      risks.push({
        severity: 'Medium',
        category: 'Silent Staleness',
        affectedTaskIds: [t.id],
        headline: `P0 deliverable untouched for ${staleDays} days: ${t.title}`,
        detail: `${t.vertical} (${t.owner}) has not logged progress since ${t.lastUpdated}.`,
        recommendedAction: `Trigger Chaser Agent nudge today and verify whether scope has quietly shifted or been deprioritised.`,
      });
    }
  }

  return {
    overallHealth: risks.some((r) => r.severity === 'Critical') ? 'Amber-Red (Action Required)' : 'Healthy-Amber',
    totalRisks: risks.length,
    risks: risks.slice(0, 10),
  };
}

export function fallbackPreread({ tasks = [], focusVertical = 'All Verticals' }) {
  const today = new Date().toISOString().slice(0, 10);
  const scoped = focusVertical === 'All Verticals' ? tasks : tasks.filter((t) => t.vertical === focusVertical);
  const ceoItems = scoped.filter((t) => t.bucket === 'CEO' && !['Completed', 'Obsolete', 'Deprioritised'].includes(t.status));
  const blocked = scoped.filter((t) => t.status === 'Blocked' || t.status === 'At Risk');
  const officeItems = scoped.filter((t) => t.bucket === 'MD & CEO Office' && !['Completed', 'Obsolete', 'Deprioritised'].includes(t.status));
  const churned = scoped.filter((t) => ['Deprioritised', 'Obsolete'].includes(t.status));
  const completed = scoped.filter((t) => t.status === 'Completed');
  const active = scoped.filter((t) => !['Completed', 'Obsolete', 'Deprioritised'].includes(t.status));

  const brief = {
    title: 'MD & CEO Weekly Leadership Review Brief',
    scope: focusVertical,
    generatedDate: today,
    executiveSummary: `Across ${focusVertical}, ${active.length} workstreams are currently active. ${ceoItems.length} items need direct decisions or inputs from the MD & CEO this week, and ${blocked.length} initiatives are flagged Blocked or At Risk and need targeted escalation.`,
    metrics: {
      total: scoped.length,
      active: active.length,
      blockedOrRisk: blocked.length,
      ceoPending: ceoItems.length,
      officeActive: officeItems.length,
      completed: completed.length,
      churned: churned.length,
    },
    ceoDecisions: ceoItems.map((t) => ({
      id: t.id,
      title: t.title,
      vertical: t.vertical,
      actionType: t.ceoActionType || 'Decision',
      dueDate: t.dueDate,
      context: t.notes || 'Prepared by vertical lead and MD & CEO Office.',
      decisionAsk: t.unblockAsk || 'Approve recommended path forward.',
    })),
    escalations: blocked.map((t) => ({
      id: t.id,
      title: t.title,
      vertical: t.vertical,
      owner: t.owner,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
      unblockAsk: t.unblockAsk || 'Align cross-team owners on a revised closure date.',
    })),
    officeHighlights: officeItems.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      dueDate: t.dueDate,
      source: t.source,
    })),
    priorityChurn: churned.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      vertical: t.vertical,
      reason: t.notes || (t.auditLog?.[t.auditLog.length - 1]?.note) || 'Updated in leadership review.',
    })),
    agenda: [
      {
        slot: '00-10 min',
        topic: `Clear ${Math.min(ceoItems.length, 4)} CEO Decisions & Approvals`,
        goal: 'Sign off commercial, ministry, and budget asks holding up downstream teams.',
      },
      {
        slot: '10-25 min',
        topic: 'Resolve Blocked & At-Risk Dependencies',
        goal: 'Assign concrete unblock owners for cross-vertical bottlenecks.',
      },
      {
        slot: '25-35 min',
        topic: 'Vertical AOP Progress Check',
        goal: 'Review quarterly targets across Retail, Logistics, Transit & Tourism, and Financial Services.',
      },
      {
        slot: '35-45 min',
        topic: 'Priority Hygiene & Next Week Follow-Ups',
        goal: 'Confirm parked or dropped items and lock follow-up priorities for the Office.',
      },
    ],
  };

  return { brief };
}
