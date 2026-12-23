import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MailWarning,
  ShieldCheck,
  Upload,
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
import { computeDirectoryHealth, isValidEmail, monthsSinceUpdate, STAKEHOLDER_TYPES } from '../../data/crmSchema';

const CHART_COLORS = ['#0F2942', '#0284C7', '#059669', '#D97706', '#7C3AED', '#E11D48', '#64748B'];

export default function OverviewTab({ contacts, onJumpTab, onSelectContact, onJumpType }) {
  const health = computeDirectoryHealth(contacts);

  const typeData = STAKEHOLDER_TYPES.map((type) => ({
    name: type === 'Network Participant' ? 'Network Part.' : type,
    fullType: type,
    count: contacts.filter((c) => c.type === type).length,
  })).filter((d) => d.count > 0);

  const urgentContacts = contacts
    .filter((c) => !isValidEmail(c.email) || c.status !== 'Active' || !c.name)
    .slice(0, 6);

  const staleContacts = contacts
    .filter((c) => monthsSinceUpdate(c.lastUpdated) > 8 && c.status === 'Active')
    .slice(0, 5);

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Contacts</span>
            <Users className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{contacts.length}</div>
          <div className="text-[11px] text-emerald-700 font-medium">
            {health.active} active · {health.inactive} need follow-up
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Directory Health</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{health.score}%</div>
          <div className="text-[11px] text-slate-500">
            {health.totalIssues} item{health.totalIssues === 1 ? '' : 's'} to clean up
          </div>
        </div>

        <button
          onClick={() => onJumpTab('check')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-rose-300 p-4 space-y-1 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Email &amp; Bounce Risks</span>
            <MailWarning className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-700">{health.badEmails + health.inactive}</div>
          <div className="text-[11px] text-slate-500">
            {health.badEmails} invalid email · {health.inactive} moved/vacant
          </div>
        </button>

        <button
          onClick={() => onJumpTab('check')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-amber-300 p-4 space-y-1 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Stale (&gt;8 Months)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">{health.stale}</div>
          <div className="text-[11px] text-slate-500">Ready for team check-in</div>
        </button>
      </div>

      {/* Quick Actions Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Keep the list accurate without manual merging</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Drop a team spreadsheet or meeting note into Import &amp; Match, or run Data Check to clean up the current list.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onJumpTab('import')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Team File
          </button>
          <button
            onClick={() => onJumpTab('check')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Run Data Check
          </button>
        </div>
      </div>

      {/* Charts + Attention List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Contacts by Stakeholder Group</h3>
              <p className="text-xs text-slate-500">Click any group pill below to filter the directory</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 12 }}
                  formatter={(val) => [`${val} contacts`, 'Count']}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {typeData.map((entry, idx) => (
                    <Cell key={entry.fullType} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {typeData.map((d) => (
              <button
                key={d.fullType}
                onClick={() => onJumpType(d.fullType)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                {d.fullType} ({d.count})
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Needs Attention First
              </h3>
              <button
                onClick={() => onJumpTab('check')}
                className="text-xs font-semibold text-[#0F2942] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                View all <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {urgentContacts.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                All emails and active roles look clean right now.
              </div>
            ) : (
              <div className="space-y-2">
                {urgentContacts.map((c) => {
                  const issueText = !c.name
                    ? 'Missing person name'
                    : !isValidEmail(c.email)
                      ? c.email?.includes(',')
                        ? 'Two emails in one field'
                        : 'Invalid or missing email'
                      : `Status: ${c.status}`;
                  return (
                    <button
                      key={c.id}
                      onClick={() => onSelectContact(c)}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {c.name || '(No Name)'} · {c.organisation}
                        </div>
                        <div className="text-[11px] text-rose-700 truncate">{issueText}</div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{c.id}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {staleContacts.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Oldest Records to Confirm
              </div>
              <div className="flex flex-wrap gap-1.5">
                {staleContacts.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onSelectContact(c)}
                    className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    {c.name || c.organisation} ({c.lastUpdated})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
