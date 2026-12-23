import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  GitBranch,
  Loader2,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { STATUS_STYLES } from '../../data/schema';
import { runRiskRadar } from '../../utils/apiClient';

export default function DependencyRadarTab({ tasks, onSelectTask }) {
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const edges = [];
  for (const t of tasks) {
    for (const depId of t.dependencies || []) {
      if (byId[depId]) {
        edges.push({ upstream: byId[depId], downstream: t });
      }
    }
  }

  const handleScan = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await runRiskRadar({ tasks });
      setScanResult(res);
    } catch (err) {
      setError(err.message || 'Risk scan failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <Radar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Risk &amp; Dependency Check</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Flags cross-vertical delays, upcoming CEO bottlenecks, and stale high-priority items.
              </p>
            </div>
          </div>
          <button
            onClick={handleScan}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] disabled:opacity-60 transition shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
            {loading ? 'Checking...' : 'Run Risk Check'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}

        {scanResult && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-800">Portfolio Status:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                {scanResult.overallHealth}
              </span>
            </div>

            {scanResult.risks?.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> No critical risks flagged.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {scanResult.risks.map((r, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border space-y-2 ${
                      r.severity === 'Critical'
                        ? 'bg-rose-50/60 border-rose-200'
                        : r.severity === 'High'
                          ? 'bg-amber-50/60 border-amber-200'
                          : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          r.severity === 'Critical'
                            ? 'bg-rose-600 text-white'
                            : r.severity === 'High'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-600 text-white'
                        }`}
                      >
                        {r.severity} · {r.category}
                      </span>
                      <div className="flex gap-1">
                        {(r.affectedTaskIds || []).map((id) => (
                          <button
                            key={id}
                            onClick={() => byId[id] && onSelectTask(byId[id])}
                            className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:border-blue-400 cursor-pointer"
                          >
                            {id}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-900 flex items-start gap-1.5">
                      <AlertOctagon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-600" />
                      {r.headline}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{r.detail}</p>
                    <div className="text-[11px] text-slate-800 bg-white/80 rounded-lg p-2 border border-slate-200/80">
                      <strong>Next Step:</strong> {r.recommendedAction}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-blue-600" />
          Cross-Vertical Dependencies ({edges.length})
        </h3>

        <div className="space-y-2.5">
          {edges.map(({ upstream, downstream }, idx) => {
            const upStyle = STATUS_STYLES[upstream.status] || STATUS_STYLES.Active;
            const dnStyle = STATUS_STYLES[downstream.status] || STATUS_STYLES.Active;
            const isHot = ['Blocked', 'At Risk', 'Waiting on CEO'].includes(upstream.status);
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex flex-col md:flex-row md:items-center gap-3 ${
                  isHot ? 'bg-rose-50/40 border-rose-200' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <button
                  onClick={() => onSelectTask(upstream)}
                  className="flex-1 text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-blue-400 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-slate-500">{upstream.id}</span>
                    <span className={`px-1.5 py-0.5 rounded font-semibold border ${upStyle.bg} ${upStyle.text} ${upStyle.border}`}>
                      {upstream.status}
                    </span>
                    <span className="text-slate-500">{upstream.vertical}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-1">{upstream.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{upstream.owner} · Due {upstream.dueDate}</div>
                </button>

                <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider shrink-0 px-1">
                  <span className={isHot ? 'text-rose-700' : 'text-slate-500'}>
                    {isHot ? 'Blocking' : 'Feeds'}
                  </span>
                  <ArrowRight className={`w-4 h-4 ${isHot ? 'text-rose-600' : 'text-slate-400'}`} />
                </div>

                <button
                  onClick={() => onSelectTask(downstream)}
                  className="flex-1 text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-blue-400 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-slate-500">{downstream.id}</span>
                    <span className={`px-1.5 py-0.5 rounded font-semibold border ${dnStyle.bg} ${dnStyle.text} ${dnStyle.border}`}>
                      {downstream.status}
                    </span>
                    <span className="text-slate-500">{downstream.vertical}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-1">{downstream.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{downstream.owner} · Due {downstream.dueDate}</div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
