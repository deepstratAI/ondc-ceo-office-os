import React, { useMemo, useState } from 'react';
import {
  Download,
  MailWarning,
  Plus,
  RotateCcw,
  Search,
  ShieldOff,
  X,
} from 'lucide-react';
import {
  CONTACT_STATUSES,
  getFreshnessTier,
  isValidEmail,
  STAKEHOLDER_TYPES,
  STATUS_COLORS,
  TEAM_SOURCES,
  TYPE_COLORS,
} from '../../data/crmSchema';
import { exportContactsToExcel } from '../../utils/crmStorage';

export default function DirectoryTab({
  contacts,
  filters,
  setFilters,
  onSelectContact,
  onAddContact,
  onResetDemo,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({
    name: '',
    designation: '',
    organisation: '',
    email: '',
    type: 'Network Participant',
    city: '',
    addedBy: "CEO's office",
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filters.type !== 'All' && c.type !== filters.type) return false;
      if (filters.status !== 'All' && c.status !== filters.status) return false;
      if (filters.team !== 'All' && c.addedBy !== filters.team) return false;
      if (filters.freshness !== 'All') {
        const tier = getFreshnessTier(c.lastUpdated).label;
        if (tier !== filters.freshness) return false;
      }
      if (q) {
        const hay = [
          c.id,
          c.name,
          c.designation,
          c.organisation,
          c.email,
          c.city,
          c.addedBy,
          c.notes,
          ...(c.additionalRoles || []).map((r) => `${r.designation} ${r.organisation}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, filters]);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!draft.name.trim() && !draft.organisation.trim()) return;
    onAddContact(draft);
    setDraft({
      name: '',
      designation: '',
      organisation: '',
      email: '',
      type: 'Network Participant',
      city: '',
      addedBy: "CEO's office",
      notes: '',
    });
    setShowAdd(false);
  };

  const teams = useMemo(
    () => [...new Set([...TEAM_SOURCES, ...contacts.map((c) => c.addedBy).filter(Boolean)])],
    [contacts]
  );

  return (
    <div className="space-y-4">
      {/* Filter & Action Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search name, organisation, email, city, or notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#0F2942]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Contact
            </button>
            <button
              onClick={() => exportContactsToExcel(filtered, 'ondc-stakeholders')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel ({filtered.length})
            </button>
            <button
              onClick={onResetDemo}
              title="Restore original 60 ONDC sample contacts"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50 text-slate-700"
          >
            <option value="All">All Groups</option>
            {STAKEHOLDER_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50 text-slate-700"
          >
            <option value="All">All Statuses</option>
            {CONTACT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={filters.team}
            onChange={(e) => setFilters((f) => ({ ...f, team: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50 text-slate-700"
          >
            <option value="All">All Teams</option>
            {teams.map((tm) => (
              <option key={tm} value={tm}>{tm}</option>
            ))}
          </select>

          <select
            value={filters.freshness}
            onChange={(e) => setFilters((f) => ({ ...f, freshness: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50 text-slate-700"
          >
            <option value="All">Any Freshness</option>
            <option value="Fresh">Fresh (0-4 mo)</option>
            <option value="Due Soon">Due Soon (5-8 mo)</option>
            <option value="Stale">Stale (&gt;8 mo)</option>
          </select>

          {(filters.type !== 'All' || filters.status !== 'All' || filters.team !== 'All' || filters.freshness !== 'All' || filters.search) && (
            <button
              onClick={() => setFilters({ type: 'All', status: 'All', team: 'All', freshness: 'All', search: '' })}
              className="text-xs text-sky-700 hover:underline font-medium px-2 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Add Contact Inline Modal */}
      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-sky-200 p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Add New Stakeholder</h3>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              placeholder="Full Name"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              placeholder="Designation"
              value={draft.designation}
              onChange={(e) => setDraft({ ...draft, designation: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              required
              placeholder="Organisation"
              value={draft.organisation}
              onChange={(e) => setDraft({ ...draft, organisation: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              placeholder="Email address"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <select
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {STAKEHOLDER_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              placeholder="City"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <select
              value={draft.addedBy}
              onChange={(e) => setDraft({ ...draft, addedBy: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {TEAM_SOURCES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              placeholder="Notes (optional)"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-[#0F2942] text-white text-xs font-semibold cursor-pointer"
            >
              Save Contact
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Person &amp; Role</th>
                <th className="py-3 px-3">Organisation</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Group</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((c) => {
                const emailOk = isValidEmail(c.email);
                const fresh = getFreshnessTier(c.lastUpdated);
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectContact(c)}
                    className="hover:bg-slate-50/90 transition cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{c.name || <span className="text-rose-600 italic">(Missing name)</span>}</span>
                        {c.preferences?.doNotInvite && (
                          <span
                            title="Asked not to receive event invitations"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold"
                          >
                            <ShieldOff className="w-2.5 h-2.5" /> No Invites
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{c.designation || 'No designation'}</div>
                      {(c.additionalRoles || []).length > 0 && (
                        <div className="text-[10px] text-indigo-700 font-medium mt-0.5">
                          + Also: {c.additionalRoles.map((r) => `${r.designation}, ${r.organisation}`).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-800">{c.organisation || '(Missing)'}</div>
                      <div className="text-[11px] text-slate-400">{c.city || 'City not set'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        {!emailOk && <MailWarning className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                        <span className={emailOk ? 'text-slate-700 font-mono text-[11px]' : 'text-rose-700 font-mono text-[11px]'}>
                          {c.email || (c.preferredChannel === 'WhatsApp' ? 'WhatsApp only' : '(Missing)')}
                        </span>
                      </div>
                      {(c.secondaryEmails || []).length > 0 && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          +{c.secondaryEmails.length} secondary
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          TYPE_COLORS[c.type] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {c.type}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          STATUS_COLORS[c.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-slate-700">{c.lastUpdated || 'Unknown'}</div>
                      <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] border ${fresh.color}`}>
                        {fresh.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    No contacts match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
