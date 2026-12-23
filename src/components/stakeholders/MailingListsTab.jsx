import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Mail,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { isValidEmail } from '../../data/crmSchema';
import { exportContactsToExcel } from '../../utils/crmStorage';
import { runCrmAudience } from '../../utils/apiClient';

const PRESETS = [
  {
    id: 'newsletter',
    label: 'Quarterly Newsletter',
    mailingType: 'Quarterly Newsletter',
    prompt: 'All active stakeholders across ONDC for the FY26-27 quarterly newsletter',
  },
  {
    id: 'official',
    label: 'Government & Policy Letters',
    mailingType: 'Official Letters',
    prompt: 'Active Government officials and Board members for official letters',
  },
  {
    id: 'events',
    label: 'Event Invitations (Media & Partners)',
    mailingType: 'Event Invitations',
    prompt: 'Active Media, Investors, and Network Participants for an upcoming ONDC roundtable',
  },
  {
    id: 'transit',
    label: 'Transit & Metro Leaders',
    mailingType: 'Official Letters',
    prompt: 'Active Government and Transit leaders for public transport updates',
  },
];

export default function MailingListsTab({ contacts }) {
  const [mailingType, setMailingType] = useState('Quarterly Newsletter');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const handleBuild = async (customPrompt = prompt, customType = mailingType) => {
    setLoading(true);
    try {
      const res = await runCrmAudience({
        prompt: customPrompt,
        mailingType: customType,
        contacts,
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const selectedContacts = useMemo(() => {
    if (!result?.selectedIds) return [];
    const set = new Set(result.selectedIds);
    return contacts.filter((c) => set.has(c.id) && isValidEmail(c.email));
  }, [result, contacts]);

  const copyAllEmails = () => {
    const str = selectedContacts.map((c) => c.email).join(', ');
    navigator.clipboard?.writeText(str);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 2000);
  };

  const copyCoverDraft = () => {
    if (!result) return;
    const str = `Subject: ${result.draftSubject}\n\n${result.draftBody}`;
    navigator.clipboard?.writeText(str);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Builder Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Build a Clean Send List</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Describe who should receive this update. The safety check automatically holds back bounced emails, departed contacts, and opt-outs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setMailingType(p.mailingType);
                setPrompt(p.prompt);
                handleBuild(p.prompt, p.mailingType);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={mailingType}
            onChange={(e) => setMailingType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 text-slate-800 shrink-0"
          >
            <option value="Quarterly Newsletter">Quarterly Newsletter</option>
            <option value="Official Letters">Official Letters</option>
            <option value="Event Invitations">Event Invitations</option>
          </select>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Active Government and Transit leaders in New Delhi or Suryanagar..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#0F2942]"
          />

          <button
            onClick={() => handleBuild()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {loading ? 'Building list...' : 'Build List & Draft'}
          </button>
        </div>
      </div>

      {/* Output Grid */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            {/* Safe List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Safe Send List ({selectedContacts.length})
                  </h3>
                  <p className="text-xs text-slate-500">{result.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyAllEmails}
                    disabled={selectedContacts.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    {copiedEmails ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedEmails ? 'Copied' : 'Copy Emails'}
                  </button>
                  <button
                    onClick={() =>
                      exportContactsToExcel(
                        selectedContacts,
                        `ondc-${mailingType.toLowerCase().replace(/\s+/g, '-')}`,
                        result.heldBack || []
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F2942] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Excel
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {selectedContacts.map((c) => (
                  <div key={c.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {c.name || c.organisation} · <span className="font-normal text-slate-600">{c.organisation}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">{c.email}</div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      {c.type}
                    </span>
                  </div>
                ))}
                {selectedContacts.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No active contacts matched this filter.
                  </div>
                )}
              </div>
            </div>

            {/* Safety Check Held Back */}
            {result.heldBack?.length > 0 && (
              <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                  Held Back by Safety Check ({result.heldBack.length})
                </div>
                <div className="space-y-1.5">
                  {result.heldBack.map((h, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-white border border-amber-200/70 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <span className="font-semibold text-slate-900">{h.name || h.organisation}</span>{' '}
                        <span className="text-slate-500">({h.organisation})</span>
                      </div>
                      <span className="text-[11px] text-rose-700 font-medium">{h.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cover Email Draft */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#0F2942]" />
                  Ready-to-Send Cover Note
                </h3>
                <button
                  onClick={copyCoverDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedDraft ? 'Copied' : 'Copy Note'}
                </button>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-500">Subject: </span>
                <span className="font-semibold text-slate-900">{result.draftSubject}</span>
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                {result.draftBody}
              </pre>
            </div>
            <div className="text-[11px] text-slate-400">
              Engine: {result.engineNote || 'AI Assistant'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
