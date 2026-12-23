import React, { useState } from 'react';
import { HelpCircle, Layers, LayoutGrid, Users } from 'lucide-react';
import GuideDrawer from './GuideDrawer';

export default function Layout({ route, navigate, health, children }) {
  const [guideOpen, setGuideOpen] = useState(false);

  const navItems = [
    { id: 'hub', label: 'Home', icon: LayoutGrid },
    { id: 'tracker', label: 'Program Tracker', icon: Layers },
    { id: 'stakeholders', label: 'Stakeholders', icon: Users },
  ];

  const isLive = health?.geminiConfigured;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-[#0F2942] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            onClick={() => navigate('hub')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-500/90 flex items-center justify-center font-bold text-xs tracking-tight">
              ONDC
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight leading-none">
                MD &amp; CEO&apos;s Office
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">FY 2026-27 Workspace</div>
            </div>
          </button>

          <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#0F2942] shadow-xs'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <span
              title={isLive ? 'AI Assistants active (Gemini)' : 'AI Assistants running in local mode'}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-200 px-2.5 py-1 rounded-full bg-white/5 border border-white/10"
            >
              <span
                className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-amber-400'}`}
              />
              {isLive ? 'AI Active' : 'Local Mode'}
            </span>
            <button
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Guide</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between text-xs text-slate-500">
          <span>ONDC · MD &amp; CEO&apos;s Office</span>
          <span>Program &amp; Stakeholder Workspace</span>
        </div>
      </footer>

      <GuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
