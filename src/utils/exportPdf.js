// Executive A4 PDF generator for the Weekly Leadership Review Brief.
// Produces a clean, business-ready PDF with zero raw Markdown symbols.

export async function exportBriefToPdf(brief) {
  const { jsPDF } = await import('jspdf');
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default || autoTableMod.autoTable;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 0;

  // Header Banner
  doc.setFillColor(15, 41, 66); // ONDC Navy #0F2942
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(brief.title || 'MD & CEO Weekly Leadership Review Brief', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `ONDC MD & CEO's Office  |  Scope: ${brief.scope || 'All Verticals'}  |  Date: ${brief.generatedDate || new Date().toISOString().slice(0, 10)}`,
    margin,
    56
  );

  y = 104;

  // Executive Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const summaryLines = doc.splitTextToSize(brief.executiveSummary || '', pageWidth - margin * 2 - 24);
  const summaryHeight = Math.max(46, summaryLines.length * 14 + 26);
  doc.roundedRect(margin, y, pageWidth - margin * 2, summaryHeight, 6, 6, 'FD');

  doc.setTextColor(15, 41, 66);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('EXECUTIVE SUMMARY', margin + 12, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text(summaryLines, margin + 12, y + 32);

  y += summaryHeight + 16;

  // Metrics Strip
  const m = brief.metrics || {};
  const boxes = [
    { label: 'Active Items', val: String(m.active ?? 0), color: [29, 111, 216] },
    { label: 'CEO Decisions', val: String(m.ceoPending ?? 0), color: [217, 119, 6] },
    { label: 'Blocked / At Risk', val: String(m.blockedOrRisk ?? 0), color: [220, 38, 38] },
    { label: 'Office Active', val: String(m.officeActive ?? 0), color: [79, 70, 229] },
    { label: 'Completed', val: String(m.completed ?? 0), color: [5, 150, 105] },
  ];
  const gap = 8;
  const boxW = (pageWidth - margin * 2 - gap * (boxes.length - 1)) / boxes.length;
  boxes.forEach((b, i) => {
    const x = margin + i * (boxW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, boxW, 44, 5, 5, 'FD');
    doc.setTextColor(...b.color);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(b.val, x + 10, y + 21);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(b.label, x + 10, y + 35);
  });

  y += 62;

  const sectionHeading = (title) => {
    if (y > 720) {
      doc.addPage();
      y = 48;
    }
    doc.setTextColor(15, 41, 66);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(title, margin, y);
    y += 8;
  };

  // 1. CEO Decisions
  sectionHeading('1. Decisions & Inputs Needed from MD & CEO');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['ID', 'Type / Due', 'Vertical', 'Item & Decision Needed']],
    body:
      brief.ceoDecisions?.length > 0
        ? brief.ceoDecisions.map((d) => [
            d.id,
            `${d.actionType}\nDue ${d.dueDate}`,
            d.vertical,
            `${d.title}\nAsk: ${d.decisionAsk}`,
          ])
        : [['-', '-', '-', 'No pending MD & CEO decisions in this scope.']],
    headStyles: { fillColor: [15, 41, 66], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 6 },
    columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 78 }, 2: { cellWidth: 82 } },
  });
  y = doc.lastAutoTable.finalY + 20;

  // 2. Escalations & Blockers
  sectionHeading('2. Blocked & At-Risk Workstreams');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['ID', 'Status / Pri', 'Vertical & Owner', 'Item & Action Needed to Unblock']],
    body:
      brief.escalations?.length > 0
        ? brief.escalations.map((e) => [
            e.id,
            `${e.status}\n${e.priority} | ${e.dueDate}`,
            `${e.vertical}\n${e.owner}`,
            `${e.title}\nUnblock: ${e.unblockAsk}`,
          ])
        : [['-', '-', '-', 'No blocked or at-risk workstreams.']],
    headStyles: { fillColor: [185, 28, 28], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 6 },
    columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 78 }, 2: { cellWidth: 112 } },
  });
  y = doc.lastAutoTable.finalY + 20;

  // 3. Priority Changes
  if (brief.priorityChurn?.length > 0) {
    sectionHeading('3. Deprioritised or Closed Items (Priority Hygiene)');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['ID', 'Status', 'Vertical', 'Item & Rationale']],
      body: brief.priorityChurn.map((c) => [c.id, c.status, c.vertical, `${c.title}\nNote: ${c.reason}`]),
      headStyles: { fillColor: [71, 85, 105], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [51, 65, 85], cellPadding: 6 },
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 74 }, 2: { cellWidth: 82 } },
    });
    y = doc.lastAutoTable.finalY + 20;
  }

  // 4. Suggested Agenda
  sectionHeading('4. Proposed 45-Minute Weekly Review Agenda');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Time', 'Topic', 'Target Outcome']],
    body: (brief.agenda || []).map((a) => [a.slot, a.topic, a.goal]),
    headStyles: { fillColor: [15, 41, 66], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 6 },
    columnStyles: { 0: { cellWidth: 68 }, 1: { cellWidth: 170 } },
  });

  // Page numbers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `ONDC MD & CEO's Office  |  Page ${i} of ${pageCount}`,
      pageWidth - margin,
      doc.internal.pageSize.getHeight() - 22,
      { align: 'right' }
    );
  }

  const filename = `ONDC-Weekly-Review-Brief-${brief.generatedDate || new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

export function briefToPlainText(brief) {
  const lines = [
    `${brief.title || 'MD & CEO Weekly Leadership Review Brief'}`,
    `Scope: ${brief.scope} | Date: ${brief.generatedDate}`,
    '',
    'EXECUTIVE SUMMARY',
    brief.executiveSummary || '',
    '',
    '1. DECISIONS & INPUTS NEEDED FROM MD & CEO',
    ...(brief.ceoDecisions?.length
      ? brief.ceoDecisions.map((d, i) => `${i + 1}. [${d.id} | ${d.actionType} | Due ${d.dueDate}] ${d.title}\n   Ask: ${d.decisionAsk}`)
      : ['None pending.']),
    '',
    '2. BLOCKED & AT-RISK WORKSTREAMS',
    ...(brief.escalations?.length
      ? brief.escalations.map((e) => `- [${e.id} | ${e.status} | ${e.priority}] ${e.title} (${e.owner}, Due ${e.dueDate})\n  Unblock: ${e.unblockAsk}`)
      : ['None active.']),
    '',
    '3. PROPOSED 45-MINUTE AGENDA',
    ...(brief.agenda || []).map((a) => `- ${a.slot}: ${a.topic} (${a.goal})`),
  ];
  return lines.join('\n');
}
