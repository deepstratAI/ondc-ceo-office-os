import { SEED_CONTACTS } from '../data/crmSeed';

const CRM_STORAGE_KEY = 'ondc_ceo_office_os_contacts_v1';

export function loadContacts() {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) return structuredClone(SEED_CONTACTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return structuredClone(SEED_CONTACTS);
    return parsed;
  } catch {
    return structuredClone(SEED_CONTACTS);
  }
}

export function saveContacts(contacts) {
  try {
    localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetSeedContacts() {
  const fresh = structuredClone(SEED_CONTACTS);
  saveContacts(fresh);
  return fresh;
}

export function nextContactId(contacts) {
  const nums = contacts
    .map((c) => parseInt(String(c.id || '').replace(/^C/i, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `C${String(next).padStart(3, '0')}`;
}

export async function parseUploadedContactFile(file) {
  const name = file.name || 'uploaded-file';
  const lower = name.toLowerCase();

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const sheetsText = wb.SheetNames.map((sheetName) => {
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName], { blankrows: false });
      return wb.SheetNames.length > 1 ? `--- Sheet: ${sheetName} ---\n${csv}` : csv;
    }).join('\n\n');
    return { fileName: name, rawText: sheetsText };
  }

  const text = await file.text();
  return { fileName: name, rawText: text };
}

export async function exportContactsToExcel(contacts, filePrefix = 'ondc-stakeholder-directory', excluded = []) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const mainRows = contacts.map((c) => ({
    'Contact ID': c.id,
    Name: c.name || '(Missing)',
    Designation: c.designation || '',
    Organisation: c.organisation || '',
    'Additional Roles': (c.additionalRoles || [])
      .map((r) => `${r.designation} at ${r.organisation}`)
      .join('; '),
    Email: c.email || '',
    'Other Emails': (c.secondaryEmails || []).join('; '),
    Type: c.type,
    City: c.city || '',
    Status: c.status,
    'Preferred Channel': c.preferredChannel || 'Email',
    'Added By': c.addedBy || '',
    'Last Updated': c.lastUpdated || '',
    Notes: c.notes || '',
  }));

  const wsMain = XLSX.utils.json_to_sheet(mainRows);
  wsMain['!cols'] = [
    { wch: 11 }, { wch: 24 }, { wch: 26 }, { wch: 30 }, { wch: 28 },
    { wch: 34 }, { wch: 26 }, { wch: 20 }, { wch: 16 }, { wch: 14 },
    { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMain, excluded.length ? 'Safe Send List' : 'Stakeholders');

  if (excluded.length > 0) {
    const exRows = excluded.map((item) => ({
      'Contact ID': item.id || '',
      Name: item.name || '(Missing)',
      Organisation: item.organisation || '',
      Email: item.email || '',
      'Why Held Back': item.reason || 'Excluded by safety check',
    }));
    const wsEx = XLSX.utils.json_to_sheet(exRows);
    wsEx['!cols'] = [{ wch: 11 }, { wch: 24 }, { wch: 28 }, { wch: 32 }, { wch: 44 }];
    XLSX.utils.book_append_sheet(wb, wsEx, 'Held Back (Safety Check)');
  }

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filePrefix}-${stamp}.xlsx`);
}
