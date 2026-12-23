export const VERTICALS = [
  'Retail',
  'Logistics',
  'Transit & Tourism',
  'Financial Services',
  'Tech & Trust Stack',
];

export const BUCKETS = [
  'Initiative Teams',
  'MD & CEO Office',
  'CEO',
];

export const STATUSES = [
  'Active',
  'At Risk',
  'Blocked',
  'Waiting on CEO',
  'Deprioritised',
  'Obsolete',
  'Completed',
];

export const PRIORITIES = ['P0', 'P1', 'P2'];

export const SOURCES = [
  'Internal Review',
  'Ministry Meeting',
  'Industry Stakeholder',
  'Ad Hoc Discussion',
];

export const CEO_ACTION_TYPES = ['Approval', 'Meeting', 'Strategic Input'];

export const STATUS_STYLES = {
  Active: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  'At Risk': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-500' },
  Blocked: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
  'Waiting on CEO': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', dot: 'bg-purple-500' },
  Deprioritised: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-300', dot: 'bg-slate-400' },
  Obsolete: { bg: 'bg-zinc-100', text: 'text-zinc-500', border: 'border-zinc-300', dot: 'bg-zinc-400' },
  Completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
};

export const BUCKET_META = {
  'Initiative Teams': {
    short: 'Initiative Teams',
    description: 'Deliverables owned by vertical teams - MD & CEO Office chases to closure.',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  'MD & CEO Office': {
    short: "MD & CEO's Office",
    description: 'Board decks, ministry briefs, parliamentary Qs, newsletters & cross-cutting audits.',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  CEO: {
    short: 'CEO Action Queue',
    description: 'Approvals, high-stakes meetings & strategic inputs requiring Vibhor Jain.',
    badge: 'bg-amber-50 text-amber-900 border-amber-300',
  },
};

export const PRIORITY_STYLES = {
  P0: 'bg-rose-600 text-white',
  P1: 'bg-amber-500 text-white',
  P2: 'bg-slate-200 text-slate-700',
};
