import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { TEAM_SOURCES } from '../../data/crmSchema';
import { runCrmHygiene } from '../../utils/apiClient';

export default function DataCheckTab({
  contacts,
  onApplyFix,
  onQuickDropSubmit,
  onSelectContact,
}) {
  const [loading, setLoading] = useState(false);
  const [audit, setAudit] = useState(null);
  const [fixedIds, setFixedIds] = useState({});
  const [copiedTeam, setCopiedTeam] = useState('');

  // Quick Drop form for field teams (zero-friction adoption)
  const [dropTeam, setDropTeam] = useState('Retail team');
  const [dropText, setDropText] = useState('');
  const [dropBusy, setDropBusy] = useState(false);

  const handleRunAudit = async () => {
    setLoading(true);
    try {
      const res = await runCrmHygiene({ contacts });
      setAudit(res);
      setFixedIds({});
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickFix = (issue) => {
    onApplyFix(issue);
    setFixedIds((prev) => ({ ...prev, [issue.id]: true }));
  };

  const handleCopyPing = (team, msg) => {
    navigator.clipboard?.writeText(msg);
    setCopiedTeam(team);
    setTimeout(() => setCopiedTeam(''), 2000);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    if (dropText.trim().length < 10) return;
    setDropBusy(true);
    try {
      await onQuickDropSubmit({ teamSource: dropTeam, rawText: dropText });
      setDropText('');
    } finally {
      setDropBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Directory Data Check */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Directory Health Check</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Scans for broken emails, wrong stakeholder types, dual-hat duplicates, and vacant posts, then writes short team check-ins.
              </p>
            </div>
            <button
              onClick={handleRunAudit}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {loading ? 'Scanning directory...' : 'Run Data Check'}
            </button>
          </div>
        </div>

        {audit && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Findings ({audit.issues?.length || 0})</h3>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                  {audit.engineNote || 'AI Assistant'}
                </span>
              </div>
              <p className="text-xs text-slate-600">{audit.summary}</p>

              <div className="space-y-2.5">
                {(audit.issues || []).map((issue) => {
                  const isFixed = Boolean(fixedIds[issue.id]);
                  const sevCls =
                    issue.severity === 'High'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : issue.severity === 'Medium'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200';
                  return (
                    <div
                      key={issue.id}
                      className={`p-3.5 rounded-xl border transition space-y-1.5 ${
                        isFixed ? 'bg-emerald-50/50 border-emerald-200 opacity-75' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${sevCls}`}>
                            {issue.category}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">{issue.title}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {issue.contactId && (
                            <button
                              onClick={() => {
                                const found = contacts.find((c) => c.id === issue.contactId);
                                if (found) onSelectContact(found);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Open
                            </button>
                          )}
                          {issue.autoFixLabel && !isFixed && (
                            <button
                              onClick={() => handleOneClickFix(issue)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <Wrench className="w-3 h-3" />
                              {issue.autoFixLabel}
                            </button>
                          )}
                          {isFixed && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Fixed
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600">{issue.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Team Follow-Up Messages */}
            {audit.followUpMessages?.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#0F2942]" />
                  Ready-to-Send Team Check-Ins
                </h3>
                <p className="text-xs text-slate-500">
                  Copy and paste into WhatsApp or email to crowdsource missing emails and role confirmations from vertical teams.
                </p>
                <div className="space-y-3">
                  {audit.followUpMessages.map((fm) => (
                    <div key={fm.team} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          {fm.team} ({fm.itemCount} item{fm.itemCount === 1 ? '' : 's'})
                        </span>
                        <button
                          onClick={() => handleCopyPing(fm.team, fm.message)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {copiedTeam === fm.team ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          {copiedTeam === fm.team ? 'Copied' : 'Copy Message'}
                        </button>
                      </div>
                      <pre className="text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                        {fm.message}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Right: Team Quick Drop Portal */}
      <div className="lg:col-span-5 space-y-4">
        <form
          onSubmit={handleDrop}
          className="bg-white rounded-2xl border border-indigo-200 p-5 space-y-4 sticky top-20"
        >
          <div>
            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 mb-1.5">
              For Vertical &amp; Field Teams
            </span>
            <h2 className="text-sm font-bold text-slate-900">20-Second Team Quick Drop</h2>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Just met a stakeholder or heard someone changed jobs? Paste a quick note, email signature, or bounce message below. No spreadsheets needed.
            </p>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-slate-700">Your Team</span>
            <select
              value={dropTeam}
              onChange={(e) => setDropTeam(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              {TEAM_SOURCES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-slate-700">Contact Update or Bounced Email</span>
            <textarea
              rows={5}
              value={dropText}
              onChange={(e) => setDropText(e.target.value)}
              placeholder="Example: Met Kavita Menon today, she moved from Umang Bazaar to Dukanvala. New email is kavita.menon@dukanvala.example"
              className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-400"
            />
          </label>

          <button
            type="submit"
            disabled={dropBusy || dropText.trim().length < 10}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {dropBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {dropBusy ? 'Processing update...' : 'Send Update to Directory'}
          </button>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Updates dropped here are parsed automatically and saved with your team name and today&apos;s date so the directory stays current.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
