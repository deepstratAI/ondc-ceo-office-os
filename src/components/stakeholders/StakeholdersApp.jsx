import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Mail,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { computeDirectoryHealth, normalizeType } from '../../data/crmSchema';
import {
  loadContacts,
  nextContactId,
  resetSeedContacts,
  saveContacts,
} from '../../utils/crmStorage';
import { runCrmIngest } from '../../utils/apiClient';
import OverviewTab from './OverviewTab';
import DirectoryTab from './DirectoryTab';
import ImportMatchTab from './ImportMatchTab';
import MailingListsTab from './MailingListsTab';
import DataCheckTab from './DataCheckTab';
import ContactDrawer from './ContactDrawer';

function currentMonthYear() {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function StakeholdersApp() {
  const [contacts, setContacts] = useState(() => loadContacts());
  const [tab, setTab] = useState('overview');
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [toast, setToast] = useState('');
  const [filters, setFilters] = useState({
    type: 'All',
    status: 'All',
    team: 'All',
    freshness: 'All',
    search: '',
  });

  useEffect(() => {
    saveContacts(contacts);
  }, [contacts]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const selectedContact = contacts.find((c) => c.id === selectedContactId) || null;
  const health = computeDirectoryHealth(contacts);

  const handleUpdateContact = (contactId, patch, note, actor = "MD & CEO's Office") => {
    const stamp = currentMonthYear();
    setContacts((prev) =>
      prev.map((c) => {
        if (c.id !== contactId) return c;
        return {
          ...c,
          ...patch,
          type: patch.type ? normalizeType(patch.type) : c.type,
          lastUpdated: stamp,
          history: [...(c.history || []), { date: stamp, actor, note }],
        };
      })
    );
    showToast(`Updated ${contactId}`);
  };

  const handleAddContact = (draft) => {
    const stamp = currentMonthYear();
    const id = nextContactId(contacts);
    const normType = normalizeType(draft.type);
    const created = {
      id,
      name: draft.name || '',
      designation: draft.designation || '',
      organisation: draft.organisation || '',
      email: draft.email || '',
      secondaryEmails: [],
      type: normType,
      rawType: normType,
      city: draft.city || '',
      addedBy: draft.addedBy || "CEO's office",
      lastUpdated: stamp,
      status: draft.email ? 'Active' : 'Needs Email',
      preferredChannel: draft.email ? 'Email' : 'WhatsApp',
      additionalRoles: [],
      preferences: {
        newsletter: true,
        officialLetters: ['Government', 'Board', 'Investor', 'Industry'].includes(normType),
        eventInvites: true,
        doNotInvite: false,
      },
      notes: draft.notes || '',
      history: [{ date: stamp, actor: draft.addedBy || "CEO's office", note: 'Added manually.' }],
    };
    setContacts((prev) => [created, ...prev]);
    showToast(`Added ${created.name || created.organisation} (${id})`);
  };

  const handleCommitActions = (actions, sourceLabel) => {
    const stamp = currentMonthYear();
    setContacts((prev) => {
      let next = [...prev];
      for (const act of actions) {
        const p = act.proposed || {};
        if (act.actionType === 'add' || !act.contactId) {
          const id = nextContactId(next);
          const normType = normalizeType(p.type || 'Network Participant');
          next = [
            {
              id,
              name: p.name || '',
              designation: p.designation || '',
              organisation: p.organisation || '',
              email: p.email || '',
              secondaryEmails: p.secondaryEmails || [],
              type: normType,
              rawType: normType,
              city: p.city || '',
              addedBy: p.addedBy || sourceLabel || 'Team upload',
              lastUpdated: stamp,
              status: p.status || (p.email ? 'Active' : 'Needs Email'),
              preferredChannel: p.preferredChannel || 'Email',
              additionalRoles: [],
              preferences: p.preferences || {
                newsletter: true,
                officialLetters: ['Government', 'Board', 'Investor', 'Industry'].includes(normType),
                eventInvites: true,
                doNotInvite: false,
              },
              notes: p.notes || '',
              history: [{ date: stamp, actor: sourceLabel || 'Import & Match', note: act.reason || 'Imported.' }],
            },
            ...next,
          ];
        } else {
          next = next.map((c) => {
            if (c.id !== act.contactId) return c;
            return {
              ...c,
              ...p,
              id: c.id,
              type: p.type ? normalizeType(p.type) : c.type,
              preferences: p.preferences ? { ...c.preferences, ...p.preferences } : c.preferences,
              lastUpdated: stamp,
              history: [
                ...(c.history || []),
                { date: stamp, actor: sourceLabel || 'Import & Match', note: `${act.title}: ${act.reason}` },
              ],
            };
          });
        }
      }
      return next;
    });
    showToast(`Saved ${actions.length} change${actions.length === 1 ? '' : 's'} to the directory`);
  };

  const handleApplyFix = (issue) => {
    if (!issue.contactId || !issue.fixPatch) return;
    const stamp = currentMonthYear();
    setContacts((prev) => {
      let updated = prev.map((c) => {
        if (c.id !== issue.contactId) return c;
        return {
          ...c,
          ...issue.fixPatch,
          lastUpdated: stamp,
          history: [
            ...(c.history || []),
            { date: stamp, actor: 'Data Check Fix', note: `${issue.category}: ${issue.autoFixLabel}` },
          ],
        };
      });
      if (issue.mergeTargetId) {
        updated = updated.filter((c) => c.id !== issue.mergeTargetId);
      }
      return updated;
    });
    showToast(`Applied fix: ${issue.autoFixLabel}`);
  };

  const handleQuickDropSubmit = async ({ teamSource, rawText }) => {
    const res = await runCrmIngest({
      rawText,
      fileName: 'Quick Drop Note',
      teamSource,
      existingContacts: contacts,
    });
    if (res.actions?.length) {
      handleCommitActions(res.actions, `${teamSource} (Quick Drop)`);
    } else {
      showToast('Checked note: directory is already up to date.');
    }
  };

  const handleResetDemo = () => {
    setContacts(resetSeedContacts());
    setSelectedContactId(null);
    showToast('Reset to the 60 ONDC baseline contacts');
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'directory', label: `Directory (${contacts.length})`, icon: Users },
    { id: 'import', label: 'Import & Match', icon: Upload, accent: true },
    { id: 'lists', label: 'Mailing Lists', icon: Mail },
    { id: 'check', label: 'Data Check & Quick Drop', icon: ShieldCheck, badge: health.badEmails + health.inactive },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Stakeholder Directory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            One live directory for government, network participants, board members, investors, industry, and media
          </p>
        </div>
        {toast && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm">
            {toast}
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-[#0F2942] text-white shadow-xs'
                  : t.accent
                    ? 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    active ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <OverviewTab
          contacts={contacts}
          onJumpTab={setTab}
          onSelectContact={(c) => setSelectedContactId(c.id)}
          onJumpType={(type) => {
            setFilters({ type, status: 'All', team: 'All', freshness: 'All', search: '' });
            setTab('directory');
          }}
        />
      )}

      {tab === 'directory' && (
        <DirectoryTab
          contacts={contacts}
          filters={filters}
          setFilters={setFilters}
          onSelectContact={(c) => setSelectedContactId(c.id)}
          onAddContact={handleAddContact}
          onResetDemo={handleResetDemo}
        />
      )}

      {tab === 'import' && (
        <ImportMatchTab
          contacts={contacts}
          onCommitActions={handleCommitActions}
        />
      )}

      {tab === 'lists' && <MailingListsTab contacts={contacts} />}

      {tab === 'check' && (
        <DataCheckTab
          contacts={contacts}
          onApplyFix={handleApplyFix}
          onQuickDropSubmit={handleQuickDropSubmit}
          onSelectContact={(c) => setSelectedContactId(c.id)}
        />
      )}

      <ContactDrawer
        contact={selectedContact}
        onClose={() => setSelectedContactId(null)}
        onUpdateContact={handleUpdateContact}
      />
    </div>
  );
}
