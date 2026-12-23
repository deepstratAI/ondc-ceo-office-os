import React from 'react';
import { BookOpen, Bot, Download, FileSpreadsheet, Layers, Users, X } from 'lucide-react';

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
              <Layers className="w-3.5 h-3.5" /> Program Tracker: Three Ownership Lanes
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
              <Users className="w-3.5 h-3.5" /> Stakeholder Directory: How It Stays Clean
            </h3>
            <ul className="space-y-2">
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">Import &amp; Match:</strong> Upload any team
                spreadsheet (.xlsx, .csv) or paste free-text notes. The assistant spots role
                changes, split cells, broken emails, and opt-outs, then asks for your approval
                before saving.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">Mailing Lists:</strong> Describe who you want to
                reach for newsletters, official letters, or event invites. Bounced emails, moved
                contacts, and opt-outs are held back automatically.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">Data Check &amp; Quick Drop:</strong> Fix data
                issues in one click, copy short check-in messages for vertical teams, or let field
                teams drop a 20-second contact update without touching a spreadsheet.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> Program Tracker AI Assistants
            </h3>
            <ul className="space-y-2">
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">1. Meeting Notes Intake:</strong> Turns review
                notes or chat threads into new tasks and status updates.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">2. Follow-Up &amp; Replies:</strong> Flags
                overdue items, drafts polite check-ins, and parses owner replies.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">3. Risk &amp; Dependency Check:</strong> Spots
                cross-vertical bottlenecks and upcoming CEO deadlines.
              </li>
              <li className="p-3 rounded-lg border border-slate-200">
                <strong className="text-slate-900">4. Weekly Review Brief (PDF):</strong> Compiles
                the live tracker into a formatted leadership brief.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Exporting for Offline Sharing
            </h3>
            <p className="flex items-center gap-1.5 text-slate-600">
              <Download className="w-3.5 h-3.5 shrink-0" />
              Both modules export formatted Excel (.xlsx) workbooks with built-in guides or safety
              exclusion logs.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
