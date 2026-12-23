import React from 'react';
import { ArrowLeft, FileSpreadsheet, MailCheck, Users } from 'lucide-react';

export default function StakeholdersPlaceholder({ navigate }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Stakeholder Directory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Next module to be populated with the contact dataset.
          </p>
        </div>
        <button
          onClick={() => navigate('tracker')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Program Tracker
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">Multi-Format Import &amp; Deduplication</h3>
            <p className="text-xs text-slate-600">
              Upload team spreadsheets in varying formats, normalise fields, and merge duplicate records with conflict logs.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <MailCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">Role-Change &amp; Freshness Checks</h3>
            <p className="text-xs text-slate-600">
              Flag stale contacts before emails bounce and turn short team updates into verified role changes.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <Users className="w-5 h-5 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">Audience Lists</h3>
            <p className="text-xs text-slate-600">
              Build clean distribution lists for official letters, event invitations, and quarterly newsletters.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
