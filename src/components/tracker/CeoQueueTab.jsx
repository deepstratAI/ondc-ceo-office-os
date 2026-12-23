import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Crown,
  Forward,
  GitBranch,
  MessageSquare,
} from 'lucide-react';
import { PRIORITY_STYLES } from '../../data/schema';

export default function CeoQueueTab({ tasks, onCeoDecision, onSelectTask }) {
  const ceoPending = tasks.filter(
    (t) => t.bucket === 'CEO' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)
  );
  const ceoDone = tasks.filter((t) => t.bucket === 'CEO' && t.status === 'Completed');

  const countDownstream = (taskId) =>
    tasks.filter((t) => (t.dependencies || []).includes(taskId) && t.status !== 'Completed');

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">CEO Queue: Vibhor Jain</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Approving an item records the decision and clears dependent blockers automatically.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-center">
            <div className="text-lg font-bold text-amber-900 tabular-nums">{ceoPending.length}</div>
            <div className="text-[10px] font-semibold uppercase text-amber-700">Pending</div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-center">
            <div className="text-lg font-bold text-emerald-700 tabular-nums">{ceoDone.length}</div>
            <div className="text-[10px] font-semibold uppercase text-emerald-600">Cleared</div>
          </div>
        </div>
      </div>

      {ceoPending.length === 0 ? (
        <div className="bg-white rounded-2xl border border-emerald-200 p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">No pending CEO items</h3>
          <p className="text-xs text-slate-500">All approvals, meetings, and inputs have been cleared.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ceoPending.map((t) => {
            const blockedDownstream = countDownstream(t.id);
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-amber-300 shadow-xs p-5 flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">{t.id}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          PRIORITY_STYLES[t.priority] || PRIORITY_STYLES.P0
                        }`}
                      >
                        {t.priority}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {t.ceoActionType || 'Decision'}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">{t.vertical}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 tabular-nums">
                      Due {t.dueDate}
                    </span>
                  </div>

                  <div>
                    <button
                      onClick={() => onSelectTask(t)}
                      className="text-left text-sm font-bold text-slate-900 hover:text-blue-700 transition cursor-pointer"
                    >
                      {t.title}
                    </button>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.notes}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950">
                    <div className="font-bold text-[10px] uppercase tracking-wider text-amber-800 mb-0.5">
                      Decision Needed
                    </div>
                    {t.unblockAsk || 'Review recommendation and confirm next step.'}
                  </div>

                  {blockedDownstream.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-center gap-2">
                      <GitBranch className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                      <span>
                        <strong>Clears {blockedDownstream.length} dependent task(s):</strong>{' '}
                        {blockedDownstream.map((d) => `${d.id} (${d.initiative})`).join(', ')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => onCeoDecision(t.id, 'approve')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => onCeoDecision(t.id, 'delegate')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition cursor-pointer"
                  >
                    <Forward className="w-3.5 h-3.5" />
                    Send to Office
                  </button>
                  <button
                    onClick={() => onCeoDecision(t.id, 'defer')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    Defer 7d
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {ceoDone.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" /> Cleared Decisions ({ceoDone.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {ceoDone.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTask(t)}
                className="py-2 flex items-center justify-between text-xs hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-mono text-slate-500">{t.id}</span>
                  <span className="font-semibold text-slate-800">{t.title}</span>
                </div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  Details <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
