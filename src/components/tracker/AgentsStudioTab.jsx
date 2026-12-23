import React, { useState } from 'react';
import {
  AlertOctagon,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  Inbox,
  Loader2,
  Mail,
  Radar,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { SAMPLE_MOM_SCENARIOS } from '../../data/ondcSeed';
import { SOURCES, VERTICALS } from '../../data/schema';
import {
  runChaserNudges,
  runIntakeAgent,
  runOwnerReplyParser,
  runPrereadAgent,
  runRiskRadar,
} from '../../utils/apiClient';
import { briefToPlainText, exportBriefToPdf } from '../../utils/exportPdf';

const ASSISTANTS = [
  {
    id: 'intake',
    icon: Inbox,
    title: 'Meeting Notes Intake',
    short: 'Turn raw meeting or chat notes into tracker updates',
    when: 'After any review meeting, ministry call, or leadership chat thread.',
    input: 'Paste raw notes or load one of the 3 sample transcripts.',
    output: 'Proposed new tasks and status changes across all 3 lanes for 1-click approval.',
  },
  {
    id: 'chaser',
    icon: Mail,
    title: 'Follow-Up & Replies',
    short: 'Draft owner check-ins and log short replies',
    when: 'Ahead of weekly reviews or whenever a team owner replies over email/chat.',
    input: 'Click scan for stale items, or paste a short reply from an owner.',
    output: 'Polite follow-up messages plus automatic status updates or CEO escalations.',
  },
  {
    id: 'risk',
    icon: Radar,
    title: 'Risk & Dependency Check',
    short: 'Spot cross-team delays and CEO bottlenecks early',
    when: 'Mid-week or before leadership syncs.',
    input: 'Reads live dependencies, due dates, and stale P0 items automatically.',
    output: 'Prioritised risk cards with concrete escalation steps for the Office.',
  },
  {
    id: 'preread',
    icon: FileText,
    title: 'Weekly Review Brief (PDF)',
    short: 'Build a formatted leadership brief ready to print',
    when: 'Before MD & CEO weekly reviews or vertical check-ins.',
    input: 'Pick All Verticals or a single vertical and click Generate Brief.',
    output: 'Clean on-screen executive brief plus 1-click A4 PDF download.',
  },
];

export default function AgentsStudioTab({
  tasks,
  onSelectTask,
  onCommitIntake,
  onApplyReplyUpdate,
}) {
  const [activeAgent, setActiveAgent] = useState('intake');

  // 1. Meeting Notes Intake state
  const [rawText, setRawText] = useState(SAMPLE_MOM_SCENARIOS[0].text);
  const [source, setSource] = useState(SAMPLE_MOM_SCENARIOS[0].source);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeResult, setIntakeResult] = useState(null);
  const [selectedNew, setSelectedNew] = useState({});
  const [selectedUpdates, setSelectedUpdates] = useState({});
  const [intakeCommitted, setIntakeCommitted] = useState(false);

  // 2. Follow-Up & Replies state
  const [chaserLoading, setChaserLoading] = useState(false);
  const [chaserResult, setChaserResult] = useState(null);
  const [replyTaskId, setReplyTaskId] = useState('LOG-02');
  const [replyText, setReplyText] = useState(
    'India Post CEPT just whitelisted production IPs. Testing is done, and we now need Vibhor (CEO) to sign off on the 50-hub SLA addendum before rollout.'
  );
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyResult, setReplyResult] = useState(null);
  const [replyCommitted, setReplyCommitted] = useState(false);

  // 3. Risk & Dependency Check state
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskResult, setRiskResult] = useState(null);

  // 4. Weekly Review Brief (PDF) state
  const [focusVertical, setFocusVertical] = useState('All Verticals');
  const [prereadLoading, setPrereadLoading] = useState(false);
  const [prereadResult, setPrereadResult] = useState(null);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [error, setError] = useState('');

  const currentMeta = ASSISTANTS.find((a) => a.id === activeAgent) || ASSISTANTS[0];
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));

  const handleRunIntake = async () => {
    setIntakeLoading(true);
    setError('');
    setIntakeCommitted(false);
    try {
      const res = await runIntakeAgent({ rawText, source, existingTasks: tasks });
      setIntakeResult(res);
      const newMap = {};
      (res.newTasks || []).forEach((_, idx) => (newMap[idx] = true));
      const updMap = {};
      (res.taskUpdates || []).forEach((_, idx) => (updMap[idx] = true));
      setSelectedNew(newMap);
      setSelectedUpdates(updMap);
    } catch (err) {
      setError(err.message || 'Could not process meeting notes.');
    } finally {
      setIntakeLoading(false);
    }
  };

  const handleCommitIntake = () => {
    if (!intakeResult) return;
    const chosenNew = (intakeResult.newTasks || []).filter((_, i) => selectedNew[i]);
    const chosenUpd = (intakeResult.taskUpdates || []).filter((_, i) => selectedUpdates[i]);
    onCommitIntake({ newTasks: chosenNew, taskUpdates: chosenUpd });
    setIntakeCommitted(true);
  };

  const handleRunChaser = async () => {
    setChaserLoading(true);
    setError('');
    try {
      const res = await runChaserNudges({ tasks });
      setChaserResult(res);
    } catch (err) {
      setError(err.message || 'Could not generate follow-ups.');
    } finally {
      setChaserLoading(false);
    }
  };

  const handleParseReply = async () => {
    const task = tasks.find((t) => t.id === replyTaskId);
    if (!task) return;
    setReplyLoading(true);
    setError('');
    setReplyCommitted(false);
    try {
      const res = await runOwnerReplyParser({ task, replyText });
      setReplyResult(res);
    } catch (err) {
      setError(err.message || 'Could not interpret owner reply.');
    } finally {
      setReplyLoading(false);
    }
  };

  const handleRunRisk = async () => {
    setRiskLoading(true);
    setError('');
    try {
      const res = await runRiskRadar({ tasks });
      setRiskResult(res);
    } catch (err) {
      setError(err.message || 'Risk scan failed.');
    } finally {
      setRiskLoading(false);
    }
  };

  const handleRunPreread = async () => {
    setPrereadLoading(true);
    setError('');
    try {
      const res = await runPrereadAgent({ tasks, focusVertical });
      setPrereadResult(res);
    } catch (err) {
      setError(err.message || 'Could not build weekly brief.');
    } finally {
      setPrereadLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!prereadResult?.brief) return;
    setPdfExporting(true);
    try {
      await exportBriefToPdf(prereadResult.brief);
    } finally {
      setPdfExporting(false);
    }
  };

  const handleCopyPlain = () => {
    if (!prereadResult?.brief) return;
    navigator.clipboard?.writeText(briefToPlainText(prereadResult.brief));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const brief = prereadResult?.brief || null;

  return (
    <div className="space-y-5">
      {/* All 4 Assistants Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ASSISTANTS.map((a) => {
          const Icon = a.icon;
          const active = activeAgent === a.id;
          return (
            <button
              key={a.id}
              onClick={() => {
                setActiveAgent(a.id);
                setError('');
              }}
              className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                active
                  ? 'bg-[#0F2942] text-white border-[#0F2942] shadow-xs'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-300' : 'text-blue-600'}`} />
                <span>{a.title}</span>
              </div>
              <p className={`text-[11px] mt-1 leading-snug ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                {a.short}
              </p>
            </button>
          );
        })}
      </div>

      {/* Plain-English Orientation Strip for First-Time Users */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-sky-50/60 border border-sky-200/80 rounded-xl p-3.5 text-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">When to use</span>
          <p className="text-slate-700 mt-0.5">{currentMeta.when}</p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">What you give it</span>
          <p className="text-slate-700 mt-0.5">{currentMeta.input}</p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">What it produces</span>
          <p className="text-slate-700 mt-0.5">{currentMeta.output}</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* === 1. MEETING NOTES INTAKE === */}
      {activeAgent === 'intake' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-slate-700">Source:</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_MOM_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => {
                    setRawText(sc.text);
                    setSource(sc.source);
                    setIntakeResult(null);
                    setIntakeCommitted(false);
                  }}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 transition cursor-pointer"
                >
                  Sample: {sc.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-slate-200 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            placeholder="Paste raw meeting notes, ministry readouts, or chat messages..."
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              Nothing changes in the tracker until you review and approve the extracted items below.
            </span>
            <button
              onClick={handleRunIntake}
              disabled={intakeLoading || !rawText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] disabled:opacity-60 transition cursor-pointer"
            >
              {intakeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              {intakeLoading ? 'Reading Notes...' : 'Extract Tasks & Updates'}
            </button>
          </div>

          {intakeResult && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800">
                <strong>Summary:</strong> {intakeResult.summary}
              </div>

              {intakeResult.taskUpdates?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Proposed Updates to Existing Tasks ({intakeResult.taskUpdates.length})
                  </h4>
                  <div className="space-y-2">
                    {intakeResult.taskUpdates.map((u, idx) => (
                      <label
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-xl border border-amber-200 bg-amber-50/50 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(selectedUpdates[idx])}
                          onChange={(e) => setSelectedUpdates((m) => ({ ...m, [idx]: e.target.checked }))}
                          className="mt-1"
                        />
                        <div className="space-y-0.5 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-slate-700">{u.taskId}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 font-semibold text-[10px]">
                              {u.changeType} → {u.proposedStatus}
                            </span>
                            {u.proposedDueDate && (
                              <span className="text-[11px] text-slate-600">Due: {u.proposedDueDate}</span>
                            )}
                          </div>
                          <div className="font-semibold text-slate-900">{u.existingTitle}</div>
                          <div className="text-[11px] text-slate-600">{u.rationale}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {intakeResult.newTasks?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    New Action Items ({intakeResult.newTasks.length})
                  </h4>
                  <div className="space-y-2">
                    {intakeResult.newTasks.map((t, idx) => (
                      <label
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(selectedNew[idx])}
                          onChange={(e) => setSelectedNew((m) => ({ ...m, [idx]: e.target.checked }))}
                          className="mt-1"
                        />
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-[10px]">
                              {t.bucket}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[10px]">
                              {t.vertical}
                            </span>
                            <span className="font-bold text-[10px] text-rose-700">{t.priority}</span>
                            <span className="text-[11px] text-slate-500">
                              {t.owner} · Due {t.dueDate}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-900">{t.title}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                {intakeCommitted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4" /> Saved to Program Tracker
                  </span>
                ) : (
                  <button
                    onClick={handleCommitIntake}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Approve &amp; Save Selected Items
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* === 2. FOLLOW-UP & REPLIES === */}
      {activeAgent === 'chaser' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">1. Draft Follow-Ups for Stale or Blocked Tasks</h3>
              <button
                onClick={handleRunChaser}
                disabled={chaserLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] disabled:opacity-60 shrink-0 cursor-pointer"
              >
                {chaserLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                Draft Follow-Ups
              </button>
            </div>

            {chaserResult && (
              <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1 pt-2 border-t border-slate-100">
                {(chaserResult.nudges || []).map((n, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-700">
                        {n.taskId} · {n.owner}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {n.channel}
                      </span>
                    </div>
                    <div className="text-[11px] text-rose-700 font-medium">{n.reason}</div>
                    <p className="text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                      {n.draftMessage}
                    </p>
                    <button
                      onClick={() => {
                        setReplyTaskId(n.taskId);
                        setReplyCommitted(false);
                        setReplyResult(null);
                      }}
                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Test owner reply for {n.taskId} →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">2. Parse an Owner&apos;s Reply into a Tracker Update</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Task</label>
                <select
                  value={replyTaskId}
                  onChange={(e) => {
                    setReplyTaskId(e.target.value);
                    setReplyResult(null);
                    setReplyCommitted(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium"
                >
                  {tasks
                    .filter((t) => !['Completed', 'Obsolete'].includes(t.status))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} ({t.status}) · {t.title.slice(0, 64)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner Reply (Email or Chat)</label>
                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <button
                onClick={handleParseReply}
                disabled={replyLoading || !replyText.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] text-white font-semibold hover:bg-[#163A5C] disabled:opacity-60 transition cursor-pointer"
              >
                {replyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Interpret Reply
              </button>
            </div>

            {replyResult && (
              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2.5 text-xs">
                <div className="font-bold text-sky-950">Proposed Update ({replyResult.taskId})</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    Status: <strong>{replyResult.proposedStatus}</strong>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    Lane: <strong>{replyResult.proposedBucket}</strong>
                  </div>
                </div>
                <p className="text-slate-700">{replyResult.summaryNote}</p>
                {replyCommitted ? (
                  <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Applied to Tracker
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      onApplyReplyUpdate(replyResult);
                      setReplyCommitted(true);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Apply Update
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === 3. RISK & DEPENDENCY CHECK === */}
      {activeAgent === 'risk' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900">Portfolio Dependency &amp; Bottleneck Scan</h3>
            <button
              onClick={handleRunRisk}
              disabled={riskLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] disabled:opacity-60 transition cursor-pointer"
            >
              {riskLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
              {riskLoading ? 'Scanning...' : 'Run Risk Check'}
            </button>
          </div>

          {riskResult && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs flex items-center gap-2">
                <span className="font-semibold text-slate-800">Overall Status:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                  {riskResult.overallHealth}
                </span>
              </div>

              {riskResult.risks?.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" /> No critical risks flagged.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {riskResult.risks.map((r, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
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
                              onClick={() => byId[id] && onSelectTask?.(byId[id])}
                              className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:border-blue-400 cursor-pointer"
                            >
                              {id}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="font-bold text-slate-900 flex items-start gap-1.5">
                        <AlertOctagon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-600" />
                        {r.headline}
                      </div>
                      <p className="text-slate-700">{r.detail}</p>
                      <div className="text-[11px] bg-white p-2 rounded-lg border border-slate-200 text-slate-800">
                        <strong>Next Step:</strong> {r.recommendedAction}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === 4. WEEKLY REVIEW BRIEF (FORMATTED PREVIEW + PDF) === */}
      {activeAgent === 'preread' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-slate-700">Scope:</label>
              <select
                value={focusVertical}
                onChange={(e) => setFocusVertical(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="All Verticals">All Verticals</option>
                {VERTICALS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleRunPreread}
                disabled={prereadLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-[#163A5C] disabled:opacity-60 transition cursor-pointer"
              >
                {prereadLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                {prereadLoading ? 'Building Brief...' : 'Generate Weekly Brief'}
              </button>

              {brief && (
                <>
                  <button
                    onClick={handleDownloadPdf}
                    disabled={pdfExporting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 transition cursor-pointer"
                  >
                    {pdfExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    Download PDF
                  </button>
                  <button
                    onClick={handleCopyPlain}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Text'}
                  </button>
                </>
              )}
            </div>
          </div>

          {brief && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              {/* Document Header */}
              <div className="bg-[#0F2942] text-white px-6 py-5">
                <div className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">
                  ONDC MD &amp; CEO&apos;s Office · {brief.scope} · {brief.generatedDate}
                </div>
                <h2 className="text-lg font-bold mt-1">{brief.title}</h2>
                <p className="text-xs text-slate-200 mt-2 leading-relaxed max-w-3xl">
                  {brief.executiveSummary}
                </p>
              </div>

              <div className="p-6 space-y-6 bg-white text-xs">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { label: 'Active', val: brief.metrics?.active ?? 0, tone: 'text-blue-700' },
                    { label: 'CEO Decisions', val: brief.metrics?.ceoPending ?? 0, tone: 'text-amber-700' },
                    { label: 'Blocked / At Risk', val: brief.metrics?.blockedOrRisk ?? 0, tone: 'text-rose-700' },
                    { label: 'Office Active', val: brief.metrics?.officeActive ?? 0, tone: 'text-indigo-700' },
                    { label: 'Completed', val: brief.metrics?.completed ?? 0, tone: 'text-emerald-700' },
                  ].map((m) => (
                    <div key={m.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className={`text-xl font-bold tabular-nums ${m.tone}`}>{m.val}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{m.label}</div>
                    </div>
                  ))}
                </div>

                {/* Section 1: CEO Decisions */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#0F2942]">
                    1. Decisions &amp; Inputs Needed from MD &amp; CEO
                  </h3>
                  {brief.ceoDecisions?.length ? (
                    <div className="space-y-2">
                      {brief.ceoDecisions.map((d) => (
                        <div key={d.id} className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="font-bold text-slate-900">
                              <span className="font-mono text-amber-800 mr-1.5">{d.id}</span>
                              {d.title}
                            </div>
                            <span className="text-[11px] font-semibold text-amber-900">
                              {d.actionType} · Due {d.dueDate}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1">{d.context}</p>
                          <p className="text-amber-950 font-semibold mt-1">Decision Ask: {d.decisionAsk}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">No pending CEO decisions in this scope.</p>
                  )}
                </div>

                {/* Section 2: Escalations */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-rose-900">2. Blocked &amp; At-Risk Workstreams</h3>
                  {brief.escalations?.length ? (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500">
                            <th className="py-2 px-3">ID / Status</th>
                            <th className="py-2 px-3">Vertical &amp; Owner</th>
                            <th className="py-2 px-3">Deliverable &amp; Unblock Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {brief.escalations.map((e) => (
                            <tr key={e.id}>
                              <td className="py-2.5 px-3 whitespace-nowrap align-top">
                                <div className="font-mono font-bold text-slate-700">{e.id}</div>
                                <span className="inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                                  {e.status} · {e.priority}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-semibold text-slate-800">{e.vertical}</div>
                                <div className="text-[11px] text-slate-500">{e.owner}</div>
                                <div className="text-[11px] text-slate-500">Due {e.dueDate}</div>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-semibold text-slate-900">{e.title}</div>
                                <div className="text-rose-800 mt-0.5">Unblock: {e.unblockAsk}</div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-slate-500">No blocked or at-risk items.</p>
                  )}
                </div>

                {/* Section 3: Priority Hygiene */}
                {brief.priorityChurn?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-800">3. Deprioritised or Closed Items</h3>
                    <div className="space-y-1.5">
                      {brief.priorityChurn.map((c) => (
                        <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="font-mono font-bold text-slate-600 mr-1.5">{c.id}</span>
                          <span className="font-semibold text-slate-700">{c.title}</span>{' '}
                          <span className="text-[11px] text-slate-500">({c.status})</span>
                          <div className="text-[11px] text-slate-600 mt-0.5">{c.reason}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 4: Agenda */}
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#0F2942]">4. Proposed 45-Minute Weekly Review Agenda</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(brief.agenda || []).map((a, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] font-bold text-blue-700">{a.slot}</div>
                        <div className="font-semibold text-slate-900 mt-0.5">{a.topic}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{a.goal}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
