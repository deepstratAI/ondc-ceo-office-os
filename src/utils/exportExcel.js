// Multi-tab Excel (.xlsx) workbook generator with an embedded reader's guide tab.
// Uses SheetJS (xlsx) dynamically so initial page load stays fast.

export async function exportProgramWorkbook(tasks, allTasks = tasks) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const today = new Date().toISOString().slice(0, 10);

  // === TAB 1: Start Here - Guide ===
  const guideRows = [
    ['ONDC MD & CEO OFFICE: PROGRAM TRACKER USER GUIDE'],
    [`Exported on ${today} | Total workstreams in workbook: ${tasks.length}`],
    [''],
    ['1. HOW THIS TRACKER IS ORGANISED'],
    ['Area', 'What belongs here', 'How the Office uses it'],
    [
      'Initiative Teams',
      'Deliverables owned by vertical teams (Retail, Logistics, Transit & Tourism, Financial Services, Tech & Trust Stack).',
      'Followed up regularly until closed. Overdue or stale items trigger automated follow-up drafts.',
    ],
    [
      "MD & CEO's Office",
      'Work owned directly by the Office: board materials, ministry notes, parliamentary questions, newsletters, and compliance audits.',
      'Tracked against external deadlines and cross-checked with Analytics before submission.',
    ],
    [
      'CEO Queue',
      'Approvals, high-priority meetings, and strategic inputs requiring Vibhor Jain directly.',
      'Kept short and decision-ready. Approving an item automatically logs the decision and unblocks dependent team tasks.',
    ],
    [''],
    ['2. HANDLING SHIFTING PRIORITIES (STATUS DEFINITIONS)'],
    ['Status', 'Meaning', 'Governance Rule'],
    ['Active', 'Work is progressing on schedule.', 'Reviewed in normal weekly cadence.'],
    ['At Risk', 'Timeline or dependency is slipping.', 'Highlighted in Weekly Review Brief with revised ETA.'],
    ['Blocked', 'Cannot move forward without an external decision or fix.', 'Must carry a concrete Unblock Ask naming who needs to act.'],
    ['Waiting on CEO', 'Queued for direct MD & CEO approval, meeting, or input.', 'Surfaced at the top of the weekly review agenda.'],
    ['Deprioritised', 'Intentionally paused to protect bandwidth for higher priorities.', 'Never silently deleted; kept with rationale in the audit log.'],
    ['Obsolete', 'No longer required or superseded by another workstream.', 'Closed cleanly with rationale so teams stop chasing dead tasks.'],
    ['Completed', 'Delivered and verified.', 'Retained for quarterly reporting and board summaries.'],
    [''],
    ['3. HOW THE 4 AI ASSISTANTS WORK IN THE WEB APP'],
    ['Assistant', 'When to use it', 'What it does'],
    [
      'Meeting Notes Intake',
      'Right after an internal review, ministry meeting, or leadership chat.',
      'Reads raw unstructured notes, extracts new tasks into the right ownership lane, and flags updates or deprioritisations to existing tasks for 1-click approval.',
    ],
    [
      'Follow-Up & Replies',
      'Before weekly check-ins or when an owner replies over email/chat.',
      'Finds overdue, blocked, or stale tasks, drafts polite check-in notes, and parses short owner replies into proposed status and escalation updates.',
    ],
    [
      'Risk & Dependency Check',
      'Mid-week health scan across verticals.',
      'Spots cross-vertical dependency delays (for example, Retail waiting on Logistics or Tech), imminent CEO bottlenecks, and stale P0 commitments.',
    ],
    [
      'Weekly Review Brief (PDF)',
      'Before MD & CEO leadership reviews.',
      'Compiles the live tracker into a formatted executive summary and downloads a clean A4 PDF ready to share with leadership.',
    ],
    [''],
    ['4. TABS IN THIS WORKBOOK'],
    ['Tab Name', 'Purpose', ''],
    ['Start Here - Guide', 'This plain-English manual explaining the structure, status rules, and AI workflow.', ''],
    ['Program Tracker', 'Complete table of tracked workstreams, owners, timelines, dependencies, and unblock asks.', ''],
    ['CEO Queue & Escalations', 'Focused snapshot of pending CEO decisions and Blocked / At-Risk items for review meetings.', ''],
  ];

  const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 26 }, { wch: 52 }, { wch: 62 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Start Here - Guide');

  // === TAB 2: Program Tracker ===
  const trackerRows = tasks.map((t) => ({
    ID: t.id,
    Priority: t.priority,
    'Ownership Lane': t.bucket,
    Vertical: t.vertical,
    Initiative: t.initiative,
    Deliverable: t.title,
    Owner: t.owner,
    Status: t.status,
    'Target Date': t.dueDate,
    'Last Updated': t.lastUpdated,
    'Intake Source': t.source,
    'CEO Action': t.ceoActionType || '',
    Dependencies: (t.dependencies || []).join(', '),
    'Unblock Ask / Decision Needed': t.unblockAsk || '',
    Notes: t.notes || '',
  }));

  const wsTracker = XLSX.utils.json_to_sheet(trackerRows);
  wsTracker['!cols'] = [
    { wch: 10 },
    { wch: 9 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 48 },
    { wch: 28 },
    { wch: 15 },
    { wch: 13 },
    { wch: 13 },
    { wch: 20 },
    { wch: 15 },
    { wch: 16 },
    { wch: 42 },
    { wch: 46 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTracker, 'Program Tracker');

  // === TAB 3: CEO Queue & Escalations ===
  const reviewItems = allTasks.filter(
    (t) =>
      (t.bucket === 'CEO' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)) ||
      t.status === 'Blocked' ||
      t.status === 'At Risk'
  );

  const reviewRows = reviewItems.map((t) => ({
    Category: t.bucket === 'CEO' ? `CEO: ${t.ceoActionType || 'Decision'}` : `Escalation (${t.status})`,
    ID: t.id,
    Priority: t.priority,
    Vertical: t.vertical,
    Deliverable: t.title,
    Owner: t.owner,
    'Target Date': t.dueDate,
    'Decision / Unblock Ask': t.unblockAsk || t.notes || '',
  }));

  const wsReview = XLSX.utils.json_to_sheet(
    reviewRows.length
      ? reviewRows
      : [{ Category: 'All Clear', ID: '-', Priority: '-', Vertical: '-', Deliverable: 'No pending CEO items or escalations', Owner: '-', 'Target Date': '-', 'Decision / Unblock Ask': '-' }]
  );
  wsReview['!cols'] = [
    { wch: 22 },
    { wch: 10 },
    { wch: 9 },
    { wch: 18 },
    { wch: 46 },
    { wch: 26 },
    { wch: 13 },
    { wch: 52 },
  ];
  XLSX.utils.book_append_sheet(wb, wsReview, 'CEO Queue & Escalations');

  XLSX.writeFile(wb, `ONDC-Program-Tracker-${today}.xlsx`);
}
