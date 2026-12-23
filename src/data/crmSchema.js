export const STAKEHOLDER_TYPES = [
  'Government',
  'Network Participant',
  'Board',
  'Investor',
  'Industry',
  'Media',
  'Academic',
];

export const CONTACT_STATUSES = [
  'Active',
  'Moved Role',
  'Retired',
  'Vacant Post',
  'Needs Email',
];

export const TEAM_SOURCES = [
  "CEO's office",
  'Retail team',
  'Transit team',
  'Logistics team',
  'Finance team',
  'Mobility team',
  'Food team',
  'Tech team',
  'Tourism team',
  'Marketing',
];

export const TYPE_COLORS = {
  Government: 'bg-blue-50 text-blue-800 border-blue-200',
  'Network Participant': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Board: 'bg-purple-50 text-purple-800 border-purple-200',
  Investor: 'bg-amber-50 text-amber-800 border-amber-200',
  Industry: 'bg-teal-50 text-teal-800 border-teal-200',
  Media: 'bg-rose-50 text-rose-800 border-rose-200',
  Academic: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const STATUS_COLORS = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Moved Role': 'bg-amber-50 text-amber-800 border-amber-200',
  Retired: 'bg-slate-100 text-slate-600 border-slate-200',
  'Vacant Post': 'bg-rose-50 text-rose-700 border-rose-200',
  'Needs Email': 'bg-orange-50 text-orange-800 border-orange-200',
};

export function normalizeType(raw = '') {
  const val = String(raw || '').trim().toLowerCase().replace(/\.$/, '');
  if (!val) return 'Network Participant';
  if (val === 'np' || val.includes('network')) return 'Network Participant';
  if (val.startsWith('gov')) return 'Government';
  if (val === 'vc' || val.includes('invest')) return 'Investor';
  if (val.includes('board')) return 'Board';
  if (val.includes('media') || val.includes('press')) return 'Media';
  if (val.includes('acad') || val.includes('research')) return 'Academic';
  if (val.includes('indus') || val.includes('assoc') || val.includes('chamber')) return 'Industry';
  return raw.trim();
}

export function isValidEmail(email = '') {
  const clean = String(email || '').trim();
  if (!clean) return false;
  if (clean.includes(',') || clean.includes(' ')) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

const MONTH_MAP = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

export function parseMonthYear(str = '') {
  const s = String(str || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parts = s.split(/\s+/);
  if (parts.length >= 2) {
    const m = MONTH_MAP[parts[0].slice(0, 3).toLowerCase()];
    const y = parseInt(parts[1], 10);
    if (m !== undefined && !Number.isNaN(y)) {
      return new Date(y, m, 15);
    }
  }
  return null;
}

// Reference date aligned with the ONDC FY26-27 dataset (Dec 2026)
export const REFERENCE_DATE = new Date(2026, 11, 23);

export function monthsSinceUpdate(lastUpdated = '') {
  const d = parseMonthYear(lastUpdated);
  if (!d) return 12;
  const diffMs = REFERENCE_DATE.getTime() - d.getTime();
  return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24 * 30.4)));
}

export function getFreshnessTier(lastUpdated = '') {
  const months = monthsSinceUpdate(lastUpdated);
  if (months <= 4) return { label: 'Fresh', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', months };
  if (months <= 8) return { label: 'Due Soon', color: 'text-amber-700 bg-amber-50 border-amber-200', months };
  return { label: 'Stale', color: 'text-rose-700 bg-rose-50 border-rose-200', months };
}

export function computeDirectoryHealth(contacts = []) {
  if (!contacts.length) return { score: 100, issues: 0, stale: 0, badEmails: 0, active: 0 };
  let badEmails = 0;
  let stale = 0;
  let missingName = 0;
  let unstandardType = 0;
  let inactive = 0;

  for (const c of contacts) {
    if (c.status !== 'Active') inactive += 1;
    if (!c.name || !c.name.trim()) missingName += 1;
    if (!isValidEmail(c.email)) badEmails += 1;
    if (monthsSinceUpdate(c.lastUpdated) > 8) stale += 1;
    if (c.rawType && c.rawType !== normalizeType(c.rawType)) unstandardType += 1;
  }

  const penalty =
    badEmails * 2.5 +
    missingName * 2.5 +
    stale * 0.8 +
    unstandardType * 0.5 +
    inactive * 1.2;
  const score = Math.max(35, Math.min(100, Math.round(100 - (penalty / contacts.length) * 100 * 0.45)));

  return {
    score,
    active: contacts.length - inactive,
    inactive,
    stale,
    badEmails,
    missingName,
    unstandardType,
    totalIssues: badEmails + missingName + stale + unstandardType + inactive,
  };
}
