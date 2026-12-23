import React from 'react';
import { BookOpen, Bot, Download, FileSpreadsheet, Layers, X } from 'lucide-react';

export default function GuideDrawer({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0F2942]" />
            <h2 className="text-sm font-bold text-slate-900">Quick User Guide</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> Three Ownership Lanes
            </h3>
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <strong className="text-slate-900">Initiative Teams:</strong> Deliverables owned by
                vertical leads. The Office tracks timelines and follows up until closure.
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <strong className="text-slate-900">MD &amp; CEO&apos;s Office:</strong> Direct
                office deliverables such as board decks, ministry briefs, parliamentary responses,
                and newsletters.
              </div>
              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
                <strong className="text-amber-950">CEO Queue:</strong> Only approvals, meetings,
                and strategic inputs requiring Vibhor Jain. Approving an item automatically logs
                the decision and unblocks dependent vertical tasks.
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> What the 4 AI Assistants Do
            </h3>
            <ul className="space-y-2">
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">1. Meeting Notes Intake:</strong> Paste raw notes
                from a review, ministry call, or chat thread. It pulls out new action items and
                spots updates to existing tasks, then asks for your approval before saving.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">2. Follow-Up &amp; Replies:</strong> Flags
                overdue, blocked, or stale tasks, drafts polite check-in notes, and turns short
                owner replies into status or escalation updates.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">3. Risk &amp; Dependency Check:</strong> Finds
                cross-vertical bottlenecks (where one team&apos;s delay holds up another) and
                upcoming CEO deadlines.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">4. Weekly Review Brief (PDF):</strong> Compiles
                the live tracker into a formatted leadership brief you can download as a PDF.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Exporting for Offline Sharing
            </h3>
            <p>
              Click <strong>Export Excel (.xlsx)</strong> inside the Master Tracker to download a
              3-tab workbook containing a <em>Start Here - Guide</em> tab, the full{' '}
              <em>Program Tracker</em>, and a focused <em>CEO Queue &amp; Escalations</em> sheet.
            </p>
            <p className="flex items-center gap-1.5 text-slate-600">
              <Download className="w-3.5 h-3.5 shrink-0" />
              Use <strong>Weekly Review Brief → Download PDF</strong> for leadership pre-reads.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
