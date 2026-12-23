import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Filter,
  GitBranch,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  BUCKETS,
  BUCKET_META,
  CEO_ACTION_TYPES,
  PRIORITIES,
  PRIORITY_STYLES,
  SOURCES,
  STATUSES,
  STATUS_STYLES,
  VERTICALS,
} from '../../data/schema';
import { exportProgramWorkbook } from '../../utils/exportExcel';

export default function MasterTrackerTab({
  tasks,
  filters,
  setFilters,
  onSelectTask,
  onQuickStatusChange,
  onAddTask,
  onResetDemo,
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showArchived, setShowArchived] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [draft, setDraft] = useState({
    title: '',
    vertical: 'Retail',
    initiative: 'DigiDukaan',
    bucket: 'Initiative Teams',
    ceoActionType: 'Approval',
    owner: '',
    priority: 'P1',
    status: 'Active',
    source: 'Internal Review',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    unblockAsk: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (!showArchived && ['Deprioritised', 'Obsolete'].includes(t.status)) return false;
      if (filters.bucket !== 'All' && t.bucket !== filters.bucket) return false;
      if (filters.vertical !== 'All' && t.vertical !== filters.vertical) return false;
      if (filters.status !== 'All' && t.status !== filters.status) return false;
      if (filters.source !== 'All' && t.source !== filters.source) return false;
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${t.id} ${t.title} ${t.owner} ${t.initiative} ${t.vertical} ${t.notes} ${t.stakeholderRef || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, filters, showArchived]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      await exportProgramWorkbook(filtered, tasks);
    } finally {
      setExporting(false);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    onAddTask({
      ...draft,
      owner:
        draft.owner.trim() ||
        (draft.bucket === 'CEO'
          ? 'Vibhor Jain (MD & CEO)'
          : draft.bucket === 'MD & CEO Office'
            ? "Program Manager (MD & CEO's Office)"
            : 'Vertical Owner'),
      ceoActionType: draft.bucket === 'CEO' ? draft.ceoActionType : null,
    });
    setShowAddModal(false);
    setDraft((prev) => ({ ...prev, title: '', owner: '', unblockAsk: '', notes: '' }));
  };

  const clearFilters = () =>
    setFilters({ bucket: 'All', vertical: 'All', status: 'All', source: 'All', search: '' });

  const hasActiveFilters =
    filters.bucket !== 'All' ||
    filters.vertical !== 'All' ||
    filters.status !== 'All' ||
    filters.source !== 'All' ||
    Boolean(filters.search.trim());

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search task ID, initiative, owner, or stakeholder..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
            <button
              onClick={handleExportExcel}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-60 transition cursor-pointer"
              title="Downloads a 3-tab Excel workbook with a Start Here guide, full tracker, and CEO escalations sheet"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              )}
              Export Excel (.xlsx)
            </button>
            <button
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Sample Data
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />

          <select
            value={filters.bucket}
            onChange={(e) => setFilters((f) => ({ ...f, bucket: e.target.value }))}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
          >
            <option value="All">All Owners</option>
            {BUCKETS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={filters.vertical}
            onChange={(e) => setFilters((f) => ({ ...f, vertical: e.target.value }))}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
          >
            <option value="All">All Verticals</option>
            {VERTICALS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.source}
            onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value }))}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
          >
            <option value="All">All Sources</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-slate-300"
            />
            Show parked / dropped
          </label>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing <strong className="text-slate-900">{filtered.length}</strong> of {tasks.length} items · Click any row for audit history and dependencies
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4 font-semibold">ID / Pri</th>
                <th className="py-3 px-4 font-semibold">Deliverable</th>
                <th className="py-3 px-4 font-semibold">Lane</th>
                <th className="py-3 px-4 font-semibold">Vertical &amp; Owner</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Target / Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((t) => {
                const st = STATUS_STYLES[t.status] || STATUS_STYLES.Active;
                const bm = BUCKET_META[t.bucket] || BUCKET_META['Initiative Teams'];
                const isChurned = ['Deprioritised', 'Obsolete'].includes(t.status);
                const overdue =
                  !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status) &&
                  new Date(t.dueDate) < new Date();
                return (
                  <tr
                    key={t.id}
                    onClick={() => onSelectTask(t)}
                    className={`hover:bg-blue-50/40 transition cursor-pointer ${
                      isChurned ? 'opacity-65 bg-slate-50/50' : ''
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap align-top">
                      <div className="font-mono font-semibold text-slate-700">{t.id}</div>
                      <span
                        className={`inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          PRIORITY_STYLES[t.priority] || PRIORITY_STYLES.P1
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-md align-top">
                      <div className={`font-semibold text-slate-900 ${isChurned ? 'line-through' : ''}`}>
                        {t.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                        <span className="font-medium text-slate-700">{t.initiative}</span>
                        {t.dependencies?.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                            <GitBranch className="w-3 h-3" /> Deps: {t.dependencies.join(', ')}
                          </span>
                        )}
                      </div>
                      {t.unblockAsk && !isChurned && t.status !== 'Completed' && (
                        <div className="mt-1 text-[11px] text-rose-700 bg-rose-50/80 border border-rose-100 rounded px-2 py-1">
                          <strong>Ask:</strong> {t.unblockAsk}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap align-top">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${bm.badge}`}>
                        {bm.short}
                      </span>
                      {t.ceoActionType && (
                        <div className="text-[10px] text-amber-800 font-semibold mt-1">
                          {t.ceoActionType}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-slate-800">{t.vertical}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{t.owner}</div>
                    </td>
                    <td
                      className="py-3 px-4 whitespace-nowrap align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={t.status}
                        onChange={(e) => onQuickStatusChange(t.id, e.target.value)}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-lg border cursor-pointer ${st.bg} ${st.text} ${st.border}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-900">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap align-top">
                      <div className={`font-medium tabular-nums ${overdue ? 'text-rose-700 font-bold' : 'text-slate-800'}`}>
                        {t.dueDate} {overdue && '· Late'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{t.source}</div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 text-sm">
                    No tasks match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add Task</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Deliverable Title *</label>
                <input
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g., Align with UP Metro on Lucknow launch press brief"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ownership Lane</label>
                  <select
                    value={draft.bucket}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        bucket: e.target.value,
                        status: e.target.value === 'CEO' ? 'Waiting on CEO' : d.status,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {BUCKETS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vertical</label>
                  <select
                    value={draft.vertical}
                    onChange={(e) => setDraft((d) => ({ ...d, vertical: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {VERTICALS.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={draft.priority}
                    onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Source</label>
                  <select
                    value={draft.source}
                    onChange={(e) => setDraft((d) => ({ ...d, source: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Date</label>
                  <input
                    type="date"
                    value={draft.dueDate}
                    onChange={(e) => setDraft((d) => ({ ...d, dueDate: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              {draft.bucket === 'CEO' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CEO Action Type</label>
                  <select
                    value={draft.ceoActionType}
                    onChange={(e) => setDraft((d) => ({ ...d, ceoActionType: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-amber-300 bg-amber-50"
                  >
                    {CEO_ACTION_TYPES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initiative</label>
                  <input
                    value={draft.initiative}
                    onChange={(e) => setDraft((d) => ({ ...d, initiative: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner</label>
                  <input
                    value={draft.owner}
                    onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))}
                    placeholder="Auto-fills if left blank"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F2942] text-white font-semibold hover:bg-[#163A5C] cursor-pointer"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
