import React, { useEffect, useState } from 'react';
import { Check, History, MailWarning, ShieldOff, X } from 'lucide-react';
import { CONTACT_STATUSES, isValidEmail, STAKEHOLDER_TYPES, TEAM_SOURCES } from '../../data/crmSchema';

export default function ContactDrawer({ contact, onClose, onUpdateContact }) {
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (contact) {
      setForm({
        name: contact.name || '',
        designation: contact.designation || '',
        organisation: contact.organisation || '',
        email: contact.email || '',
        type: contact.type || 'Network Participant',
        city: contact.city || '',
        status: contact.status || 'Active',
        preferredChannel: contact.preferredChannel || 'Email',
        addedBy: contact.addedBy || "CEO's office",
        notes: contact.notes || '',
        preferences: {
          newsletter: contact.preferences?.newsletter ?? true,
          officialLetters: contact.preferences?.officialLetters ?? false,
          eventInvites: contact.preferences?.eventInvites ?? true,
          doNotInvite: contact.preferences?.doNotInvite ?? false,
        },
      });
    } else {
      setForm(null);
    }
  }, [contact]);

  if (!contact || !form) return null;

  const emailOk = isValidEmail(form.email);

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateContact(
      contact.id,
      { ...form, rawType: form.type },
      'Updated contact details from profile drawer.'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-400">{contact.id} · {contact.addedBy}</div>
            <h2 className="text-base font-bold text-slate-900">
              {contact.name || contact.organisation || 'Stakeholder Profile'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 text-xs flex-1">
          {!emailOk && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
              <MailWarning className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Email needs attention</div>
                <div className="text-[11px] mt-0.5">
                  This contact will be held back from email lists until a valid email address is saved.
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Full Name</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Designation</span>
              <input
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-slate-700">Organisation</span>
              <input
                value={form.organisation}
                onChange={(e) => setForm({ ...form, organisation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-slate-700">Primary Email</span>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px]"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Stakeholder Group</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {STAKEHOLDER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {CONTACT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">City</span>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Preferred Channel</span>
              <select
                value={form.preferredChannel}
                onChange={(e) => setForm({ ...form, preferredChannel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Phone">Phone</option>
              </select>
            </label>
          </div>

          {(contact.additionalRoles || []).length > 0 && (
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-1">
              <div className="font-semibold text-indigo-950">Additional Roles Held</div>
              {contact.additionalRoles.map((r, idx) => (
                <div key={idx} className="text-[11px] text-indigo-900">
                  • {r.designation} at {r.organisation} ({r.type})
                </div>
              ))}
            </div>
          )}

          {(contact.secondaryEmails || []).length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-700">Other Emails on File</div>
              <div className="text-[11px] font-mono text-slate-600">
                {contact.secondaryEmails.join(', ')}
              </div>
            </div>
          )}

          {/* Communication Preferences */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="font-semibold text-slate-900">Mailing Preferences</div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.preferences.newsletter}
                onChange={(e) =>
                  setForm({ ...form, preferences: { ...form.preferences, newsletter: e.target.checked } })
                }
              />
              <span>Include in Quarterly Newsletter</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.preferences.officialLetters}
                onChange={(e) =>
                  setForm({ ...form, preferences: { ...form.preferences, officialLetters: e.target.checked } })
                }
              />
              <span>Include in Official Letters</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.preferences.eventInvites && !form.preferences.doNotInvite}
                disabled={form.preferences.doNotInvite}
                onChange={(e) =>
                  setForm({ ...form, preferences: { ...form.preferences, eventInvites: e.target.checked } })
                }
              />
              <span>Include in Event Invitations</span>
            </label>
            <label className="flex items-center gap-2 pt-1.5 border-t border-slate-200 text-rose-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.preferences.doNotInvite}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferences: {
                      ...form.preferences,
                      doNotInvite: e.target.checked,
                      eventInvites: e.target.checked ? false : form.preferences.eventInvites,
                    },
                  })
                }
              />
              <ShieldOff className="w-3.5 h-3.5" />
              <span>Do Not Send Event Invitations (Opted Out)</span>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Notes &amp; Context</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Do not call before 11 AM, met at Surat event..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </label>

          {/* Change History */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="font-semibold text-slate-700 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Change History
            </div>
            <div className="space-y-1.5">
              {(contact.history || []).slice().reverse().map((h, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                  <span className="font-semibold text-slate-800">{h.date}</span> ·{' '}
                  <span className="text-slate-500">{h.actor}</span>
                  <div className="text-slate-600 mt-0.5">{h.note}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sticky bottom-0 bg-white pt-3 pb-2 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 font-medium text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] text-white font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
