import { SEED_TASKS } from '../data/ondcSeed';

const STORAGE_KEY = 'ondc_ceo_office_os_tasks_v1';

export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(SEED_TASKS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return structuredClone(SEED_TASKS);
    return parsed;
  } catch {
    return structuredClone(SEED_TASKS);
  }
}

export function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetSeedTasks() {
  const fresh = structuredClone(SEED_TASKS);
  saveTasks(fresh);
  return fresh;
}

export function exportTasksToCsv(tasks) {
  const headers = [
    'ID',
    'Title',
    'Vertical',
    'Initiative',
    'Bucket',
    'CEO Action Type',
    'Owner',
    'Priority',
    'Status',
    'Source',
    'Due Date',
    'Last Updated',
    'Dependencies',
    'Unblock Ask',
    'Notes',
  ];

  const escape = (val) => {
    const str = Array.isArray(val) ? val.join('; ') : String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = tasks.map((t) =>
    [
      t.id,
      t.title,
      t.vertical,
      t.initiative,
      t.bucket,
      t.ceoActionType || '',
      t.owner,
      t.priority,
      t.status,
      t.source,
      t.dueDate,
      t.lastUpdated,
      t.dependencies || [],
      t.unblockAsk || '',
      t.notes || '',
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ondc-program-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(filename, content, mimeType = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function nextTaskId(tasks, vertical, bucket) {
  const prefix =
    bucket === 'CEO'
      ? 'CEO'
      : bucket === 'MD & CEO Office'
        ? 'OFF'
        : vertical === 'Retail'
          ? 'RET'
          : vertical === 'Logistics'
            ? 'LOG'
            : vertical === 'Transit & Tourism'
              ? 'TT'
              : vertical === 'Financial Services'
                ? 'FIN'
                : 'TECH';
  const existingNums = tasks
    .filter((t) => t.id.startsWith(`${prefix}-`))
    .map((t) => parseInt(t.id.split('-')[1], 10))
    .filter((n) => !Number.isNaN(n));
  const next = (existingNums.length ? Math.max(...existingNums) : 0) + 1;
  return `${prefix}-${String(next).padStart(2, '0')}`;
}
