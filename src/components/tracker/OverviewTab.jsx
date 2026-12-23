import React from 'react';
import {
  AlertTriangle,
  Archive,
  Briefcase,
  CheckCircle2,
  Clock,
  Crown,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AOP_GOALS } from '../../data/ondcSeed';
import { VERTICALS } from '../../data/schema';

export default function OverviewTab({ tasks, onJumpBucket, onJumpVertical, onSelectTask }) {
  const today = new Date();
  const activeTasks = tasks.filter((t) => !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status));
  const blockedOrRisk = tasks.filter((t) => t.status === 'Blocked' || t.status === 'At Risk');
  const ceoPending = tasks.filter(
    (t) => t.bucket === 'CEO' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)
  );
  const officeActive = tasks.filter(
    (t) => t.bucket === 'MD & CEO Office' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)
  );
  const teamActive = tasks.filter(
    (t) => t.bucket === 'Initiative Teams' && !['Completed', 'Deprioritised', 'Obsolete'].includes(t.status)
  );
  const churned = tasks.filter((t) => ['Deprioritised', 'Obsolete'].includes(t.status));
  const completed = tasks.filter((t) => t.status === 'Completed');

  const staleCount = activeTasks.filter((t) => {
    const days = Math.floor((today - new Date(t.lastUpdated || t.dueDate)) / (1000 * 60 * 60 * 24));
    return days >= 6;
  }).length;

  const verticalChartData = VERTICALS.map((v) => {
    const vt = tasks.filter((t) => t.vertical === v);
    return {
      name:
        v === 'Transit & Tourism'
          ? 'Transit'
          : v === 'Financial Services'
            ? 'FinServ'
            : v === 'Tech & Trust Stack'
              ? 'Tech'
              : v,
      Active: vt.filter((t) => t.status === 'Active' || t.status === 'Waiting on CEO').length,
      'At Risk/Blocked': vt.filter((t) => t.status === 'At Risk' || t.status === 'Blocked').length,
      Completed: vt.filter((t) => t.status === 'Completed').length,
      'Parked/Dropped': vt.filter((t) => t.status === 'Deprioritised' || t.status === 'Obsolete').length,
    };
  });

  const bucketData = [
    { name: 'Initiative Teams', count: teamActive.length, color: '#0284C7' },
    { name: "MD & CEO's Office", count: officeActive.length, color: '#4F46E5' },
    { name: 'CEO Queue', count: ceoPending.length, color: '#D97706' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onJumpBucket('Initiative Teams')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-sky-300 hover:shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Initiative Teams</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{teamActive.length}</span>
            <span className="text-xs text-slate-500">open tasks</span>
          </div>
        </button>

        <button
          onClick={() => onJumpBucket('MD & CEO Office')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>MD &amp; CEO&apos;s Office</span>
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{officeActive.length}</span>
            <span className="text-xs text-slate-500">active items</span>
          </div>
        </button>

        <button
          onClick={() => onJumpBucket('CEO')}
          className="text-left bg-amber-50/70 rounded-xl border border-amber-200 p-4 hover:border-amber-400 hover:shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span>CEO Queue</span>
            <Crown className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-950 tabular-nums">{ceoPending.length}</span>
            <span className="text-xs text-amber-800">pending decisions</span>
          </div>
        </button>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Escalations &amp; Hygiene</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-700 tabular-nums">{blockedOrRisk.length}</span>
            <span className="text-xs text-slate-500">blocked / at risk</span>
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-600" /> {staleCount} stale
            </span>
            <span className="inline-flex items-center gap-1">
              <Archive className="w-3 h-3 text-slate-500" /> {churned.length} parked
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {completed.length} done
            </span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Status by Vertical</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={verticalChartData} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="Active" stackId="a" fill="#2563EB" />
                <Bar dataKey="At Risk/Blocked" stackId="a" fill="#E11D48" />
                <Bar dataKey="Completed" stackId="a" fill="#059669" />
                <Bar dataKey="Parked/Dropped" stackId="a" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Open Work by Owner</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bucketData} layout="vertical" margin={{ top: 0, right: 16, left: 6, bottom: 0 }}>
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
                  {bucketData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AOP Progress Cards */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">FY 2026-27 Annual Goals by Vertical</h3>
          <span className="text-[11px] text-slate-500">Click a card to filter tasks</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {AOP_GOALS.map((g) => {
            const vTasks = tasks.filter((t) => t.vertical === g.vertical);
            const vBlocked = vTasks.filter((t) => t.status === 'Blocked' || t.status === 'At Risk').length;
            return (
              <button
                key={g.vertical}
                onClick={() => onJumpVertical(g.vertical)}
                className="text-left p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-slate-50/60 transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0F2942]">{g.vertical}</span>
                    {vBlocked > 0 ? (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        {vBlocked} flagged
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        On Track
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">{g.lead}</div>
                  <p className="text-xs text-slate-700 leading-relaxed pt-0.5">{g.fyGoal}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Annual progress</span>
                    <span className="font-semibold text-slate-800 tabular-nums">{g.progressPct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D6FD8] rounded-full"
                      style={{ width: `${g.progressPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Escalations List */}
      {blockedOrRisk.length > 0 && (
        <div className="bg-white rounded-xl border border-rose-200 p-5">
          <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            Items Needing Escalation ({blockedOrRisk.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {blockedOrRisk.slice(0, 5).map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTask(t)}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">{t.id}</span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        t.status === 'Blocked' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.status}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">{t.title}</span>
                  </div>
                  <p className="text-xs text-slate-600">{t.unblockAsk || t.notes}</p>
                </div>
                <div className="text-xs text-slate-500 shrink-0 sm:text-right">
                  <div className="font-medium text-slate-700">{t.vertical}</div>
                  <div>Due {t.dueDate}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
