import React from 'react';
import { ArrowRight, Layers, Users } from 'lucide-react';

export default function LandingHub({ navigate }) {
  return (
    <div className="max-w-4xl mx-auto py-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          MD &amp; CEO&apos;s Office Workspace
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Choose a workspace below to track cross-vertical initiatives, prepare weekly reviews, or
          manage stakeholder lists.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <button
          onClick={() => navigate('tracker')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md p-6 transition cursor-pointer flex flex-col justify-between gap-6 group"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0F2942] border border-sky-200 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Active
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Program Tracker</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Track priorities across Retail, Logistics, Transit &amp; Tourism, Financial
                Services, and Tech. Includes a dedicated CEO approval queue, dependency checks,
                multi-tab Excel export, and PDF weekly briefs.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] group-hover:text-blue-700">
            Open Program Tracker <ArrowRight className="w-4 h-4" />
          </div>
        </button>

        <button
          onClick={() => navigate('stakeholders')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-md p-6 transition cursor-pointer flex flex-col justify-between gap-6 group"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Active
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Stakeholder Directory</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                One live contact directory across government, network participants, board members,
                investors, and media. Import messy team files, catch role changes before emails
                bounce, and export clean mailing lists.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800 group-hover:text-indigo-600">
            Open Stakeholder Directory <ArrowRight className="w-4 h-4" />
          </div>
        </button>
      </section>
    </div>
  );
}
