import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  GitBranch,
  History,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BUCKETS,
  PRIORITIES,
  STATUSES,
  STATUS_STYLES,
} from '../../data/schema';

export default function TaskDrawer({ task, allTasks, onClose, onUpdateTask, onNavigateStakeholders }) {
  const [auditNote, setAuditNote] = useState('');
  const [churnReason, setChurnReason] = useState('');
  const [churnMode, setChurnMode] = useState(null); // 'Deprioritised' | 'Obsolete'

  if (!task) return null;

  const st = STATUS_STYLES[task.status] || STATUS_STYLES.Active;
  const upstream = (task.dependencies || [])
    .map((id) => allTasks.find((t) => t.id === id))
    .filter(Boolean);
  const downstream = allTasks.filter((t) => (t.dependencies || []).includes(task.id));

  const addLog = (e) => {
    e.preventDefault();
    if (!auditNote.trim()) return;
    onUpdateTask(task.id, {}, auditNote.trim(), "MD & CEO's Office");
    setAuditNote('');
  };

  const applyChurn = () => {
    if (!churnMode) return;
    const reason =
      churnReason.trim() ||
      (churnMode === 'Deprioritised'
        ? 'Parked in review to focus bandwidth on P0 priorities.'
        : 'Closed as no longer required / superseded.');
    onUpdateTask(
      task.id,
      { status: churnMode, unblockAsk: '' },
      `Marked ${churnMode}: ${reason}`,
      "MD & CEO's Office"
    );
    setChurnMode(null);
    setChurnReason('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-500">{task.id}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${st.bg} ${st.text} ${st.border}`}>
                {task.status}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {task.vertical}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-1.5 leading-snug">{task.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 text-xs">
          {/* Quick Inline Controls */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                Bucket
              </label>
              <select
                value={task.bucket}
                onChange={(e) =>
                  onUpdateTask(
                    task.id,
                    { bucket: e.target.value },
                    `Re-routed ownership bucket to ${e.target.value}`
                  )
                }
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
              >
                {BUCKETS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                Status
              </label>
              <select
                value={task.status}
                onChange={(e) =>
                  onUpdateTask(
                    task.id,
                    { status: e.target.value },
                    `Status changed from ${task.status} to ${e.target.value}`
                  )
                }
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                Priority
              </label>
              <select
                value={task.priority}
                onChange={(e) =>
                  onUpdateTask(
                    task.id,
                    { priority: e.target.value },
                    `Priority adjusted from ${task.priority} to ${e.target.value}`
                  )
                }
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Primary Owner</div>
              <div className="font-semibold text-slate-900 mt-0.5">{task.owner}</div>
              {task.supportingOwner && (
                <div className="text-[11px] text-slate-500 mt-0.5">Support: {task.supportingOwner}</div>
              )}
            </div>
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Timeline &amp; Source</div>
              <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Due {task.dueDate}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Source: {task.source} · Updated {task.lastUpdated}
              </div>
            </div>
          </div>

          {/* Stakeholder Cross-link to Problem 3 */}
          {task.stakeholderRef && (
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-indigo-700 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase text-indigo-700">
                    Linked External Stakeholders (P3 CRM Bridge)
                  </div>
                  <div className="text-xs font-medium text-indigo-950 mt-0.5">{task.stakeholderRef}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onNavigateStakeholders();
                }}
                className="text-[11px] font-semibold text-indigo-700 hover:underline shrink-0 cursor-pointer"
              >
                View CRM →
              </button>
            </div>
          )}

          {/* Notes & Unblock Ask */}
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Context &amp; Notes
              </div>
              <p className="text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                {task.notes || 'No additional notes logged.'}
              </p>
            </div>
            {task.unblockAsk && (
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-rose-700 mb-1">
                  What&apos;s Needed to Unblock / Decide
                </div>
                <p className="text-rose-900 leading-relaxed bg-rose-50 p-3 rounded-lg border border-rose-200">
                  {task.unblockAsk}
                </p>
              </div>
            )}
          </div>

          {/* Dependencies */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" /> Cross-Initiative Dependencies
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70">
                <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                  Upstream (Blocked By)
                </div>
                {upstream.length ? (
                  upstream.map((u) => (
                    <div key={u.id} className="text-xs py-1">
                      <span className="font-mono font-semibold text-slate-700">{u.id}</span> ·{' '}
                      <span className="font-medium">{u.status}</span>
                      <div className="text-[11px] text-slate-600 truncate">{u.title}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-[11px] text-slate-400">None</div>
                )}
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70">
                <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                  Downstream (Impacts)
                </div>
                {downstream.length ? (
                  downstream.map((d) => (
                    <div key={d.id} className="text-xs py-1">
                      <span className="font-mono font-semibold text-slate-700">{d.id}</span> ·{' '}
                      <span className="font-medium">{d.vertical}</span>
                      <div className="text-[11px] text-slate-600 truncate">{d.title}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-[11px] text-slate-400">None</div>
                )}
              </div>
            </div>
          </div>

          {/* Priority Churn Governance Actions */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Priority Churn &amp; Hygiene Actions
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  onUpdateTask(task.id, { status: 'Completed', unblockAsk: '' }, 'Marked Completed & closed loop.')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Close / Complete
              </button>
              <button
                onClick={() => setChurnMode('Deprioritised')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" /> Deprioritise / Park
              </button>
              <button
                onClick={() => setChurnMode('Obsolete')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 font-medium hover:bg-slate-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Mark No Longer Required
              </button>
            </div>

            {churnMode && (
              <div className="p-3 rounded-lg bg-white border border-amber-300 space-y-2">
                <div className="font-semibold text-slate-800">
                  Log rationale for marking <em>{churnMode}</em> (recorded in Audit Trail):
                </div>
                <input
                  value={churnReason}
                  onChange={(e) => setChurnReason(e.target.value)}
                  placeholder="e.g., Superseded after DPIIT review; bandwidth shifted to Mumbai launch"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setChurnMode(null)}
                    className="px-2.5 py-1 rounded text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={applyChurn}
                    className="px-3 py-1 rounded-lg bg-[#0F2942] text-white font-semibold cursor-pointer"
                  >
                    Confirm {churnMode}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Immutable Audit Trail */}
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Immutable Decision &amp; Status Audit Trail
            </div>
            <div className="space-y-2 border-l-2 border-slate-200 pl-3.5">
              {(task.auditLog || []).map((entry, idx) => (
                <div key={idx} className="text-xs">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-mono font-medium">{entry.date}</span>
                    <span>·</span>
                    <span className="font-semibold text-slate-700">{entry.actor}</span>
                  </div>
                  <p className="text-slate-700 mt-0.5">{entry.note}</p>
                </div>
              ))}
            </div>

            <form onSubmit={addLog} className="flex gap-2 pt-1">
              <input
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
                placeholder="Log follow-up note or decision update..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Send className="w-3 h-3" /> Log
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
