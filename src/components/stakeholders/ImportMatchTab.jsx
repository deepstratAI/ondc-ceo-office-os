import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  ShieldOff,
  Sparkles,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { SAMPLE_TEAM_FILES } from '../../data/crmSeed';
import { TEAM_SOURCES } from '../../data/crmSchema';
import { parseUploadedContactFile } from '../../utils/crmStorage';
import { runCrmIngest } from '../../utils/apiClient';

const ACTION_BADGES = {
  add: { label: 'New Contact', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: UserPlus },
  update: { label: 'Update Record', cls: 'bg-sky-50 text-sky-700 border-sky-200', icon: UserCheck },
  role_change: { label: 'Role / Status Change', cls: 'bg-amber-50 text-amber-800 border-amber-200', icon: AlertCircle },
  opt_out: { label: 'Opt-Out / No Invites', cls: 'bg-rose-50 text-rose-700 border-rose-200', icon: ShieldOff },
};

export default function ImportMatchTab({ contacts, onCommitActions }) {
  const fileRef = useRef(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [teamSource, setTeamSource] = useState('Retail team');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState({});

  const runAnalysis = async (textToUse, fName, team) => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await runCrmIngest({
        rawText: textToUse,
        fileName: fName,
        teamSource: team,
        existingContacts: contacts,
      });
      setResult(res);
      const initial = {};
      (res.actions || []).forEach((_, idx) => {
        initial[idx] = true;
      });
      setSelectedIdx(initial);
    } catch (err) {
      setError(err.message || 'Could not process this file.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseUploadedContactFile(file);
      setFileName(parsed.fileName);
      setRawText(parsed.rawText);
      await runAnalysis(parsed.rawText, parsed.fileName, teamSource);
    } catch (err) {
      setError(`Could not read ${file.name}: ${err.message}`);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleLoadSample = async (sample) => {
    setFileName(sample.fileName);
    setTeamSource(sample.teamSource);
    setRawText(sample.rawText);
    await runAnalysis(sample.rawText, sample.fileName, sample.teamSource);
  };

  const approvedCount = Object.values(selectedIdx).filter(Boolean).length;

  const handleCommit = () => {
    if (!result?.actions?.length) return;
    const chosen = result.actions.filter((_, idx) => selectedIdx[idx]);
    if (!chosen.length) return;
    onCommitActions(chosen, fileName || teamSource);
    setResult(null);
    setRawText('');
    setFileName('');
  };

  return (
    <div className="space-y-5">
      {/* Upload or Paste Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Upload a File or Paste Notes</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Works with Excel (.xlsx), CSV (even without headers), email signatures, or WhatsApp notes. Nothing is saved until you approve.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={teamSource}
              onChange={(e) => setTeamSource(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 text-slate-700"
            >
              {TEAM_SOURCES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose File
            </button>
          </div>
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Or paste raw contact notes, email signatures, or spreadsheet rows here..."
          className="w-full p-3.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 focus:outline-none focus:border-[#0F2942]"
        />

        <div className="flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500">
            {fileName ? `Loaded: ${fileName}` : 'No file selected yet'}
          </div>
          <button
            type="button"
            disabled={loading || rawText.trim().length < 10}
            onClick={() => runAnalysis(rawText, fileName || 'Pasted Notes', teamSource)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {loading ? 'Checking against directory...' : 'Check & Match Contacts'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}
      </div>

      {/* Sample Inputs Bar */}
      <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-5 space-y-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Or test with a sample input</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Load any pre-loaded sample below to see how the assistant handles messy spreadsheets, headerless CSVs, free-text notes, and VIP lists.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_TEAM_FILES.map((s) => (
            <button
              key={s.id}
              disabled={loading}
              onClick={() => handleLoadSample(s)}
              className="text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#0F2942] hover:bg-slate-50 transition space-y-1.5 cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-[#0F2942] shrink-0" />
                <span className="truncate">{s.label}</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">{s.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Review Staging Queue */}
      {result && (
        <div className="bg-white rounded-2xl border border-sky-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Review Proposed Changes</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                  {result.engineNote || 'AI Assistant'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{result.summary}</p>
            </div>
            <button
              onClick={handleCommit}
              disabled={approvedCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save {approvedCount} Approved Change{approvedCount === 1 ? '' : 's'}
            </button>
          </div>

          {result.warnings?.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <div className="text-xs font-semibold text-amber-950">Notes &amp; Skipped Duplicates</div>
              <ul className="space-y-1 text-[11px] text-amber-900">
                {result.warnings.map((w, i) => (
                  <li key={i}>• {w}</li>
                ))}
              </ul>
            </div>
          )}

          {result.actions?.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              Everything in this file is already up to date in the directory.
            </div>
          ) : (
            <div className="space-y-2.5">
              {result.actions.map((act, idx) => {
                const meta = ACTION_BADGES[act.actionType] || ACTION_BADGES.update;
                const Icon = meta.icon;
                const checked = Boolean(selectedIdx[idx]);
                return (
                  <label
                    key={idx}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                      checked ? 'border-slate-300 bg-white' : 'border-slate-100 bg-slate-50 opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setSelectedIdx((prev) => ({ ...prev, [idx]: e.target.checked }))}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.cls}`}>
                          <Icon className="w-3 h-3" />
                          {meta.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">{act.title}</span>
                      </div>
                      <p className="text-xs text-slate-600">{act.reason}</p>
                      {act.proposed && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500">
                          {act.proposed.name && <span><strong>Name:</strong> {act.proposed.name}</span>}
                          {act.proposed.designation && <span><strong>Role:</strong> {act.proposed.designation}</span>}
                          {act.proposed.organisation && <span><strong>Org:</strong> {act.proposed.organisation}</span>}
                          {act.proposed.email && <span className="font-mono"><strong>Email:</strong> {act.proposed.email}</span>}
                          {act.proposed.status && <span><strong>Status:</strong> {act.proposed.status}</span>}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
