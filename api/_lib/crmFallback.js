// Local fallback logic for ONDC Stakeholder Directory assistants.
// Ensures the dashboard stays 100% functional even if Gemini is rate-limited or offline.

function cleanText(s = '') {
  return String(s || '').trim().replace(/^["']|["']$/g, '').trim();
}

function toTitleCase(name = '') {
  const s = cleanText(name);
  if (!s) return '';
  if (s === s.toUpperCase() || s === s.toLowerCase()) {
    return s
      .toLowerCase()
      .split(/\s+/)
      .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }
  return s;
}

function stripHonorifics(name = '') {
  return cleanText(name)
    .replace(/^(ms\.?|mr\.?|mrs\.?|dr\.?|prof\.?|col\.?\s*\(retd\.?\))\s+/i, '')
    .replace(/\s+(ias|ips|ifs)$/i, '')
    .trim();
}

function normKey(s = '') {
  return stripHonorifics(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isEmail(s = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanText(s));
}

function looksLikeBrokenEmail(s = '') {
  const t = cleanText(s);
  return !t.includes('@') && /\.(example|com|in|org|gov\.in)$/i.test(t) && !t.includes(' ');
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function inferType(org = '', role = '', teamSource = '') {
  const text = `${org} ${role} ${teamSource}`.toLowerCase();
  if (/department|ministry|metro|municipal|transport|directorate|federation|board|commissioner|secretary/.test(text)) {
    if (/board of directors/.test(text)) return 'Board';
    return 'Government';
  }
  if (/ventures|capital|partners|investor|vc/.test(text)) return 'Investor';
  if (/ledger|times|weekly|news|post|raat|media|editor|reporter|anchor|video agency/.test(text)) return 'Media';
  if (/chamber|association|forum|society|bank|cold chain/.test(text)) return 'Industry';
  if (/centre for|university|institute|academic/.test(text)) return 'Academic';
  return 'Network Participant';
}

export function fallbackCrmIngest({ rawText = '', fileName = '', teamSource = 'Team upload', existingContacts = [] }) {
  const text = String(rawText || '').trim();
  const actions = [];
  const warnings = [];

  const findByEmail = (em) => {
    const e = cleanText(em).toLowerCase();
    if (!e) return null;
    return existingContacts.find(
      (c) =>
        cleanText(c.email).toLowerCase().includes(e) ||
        (c.secondaryEmails || []).some((s) => cleanText(s).toLowerCase() === e)
    );
  };

  const findByNameAndOrg = (name, org) => {
    const nk = normKey(name);
    const ok = normKey(org);
    if (!nk) return null;
    return existingContacts.find((c) => {
      const cnk = normKey(c.name);
      const cok = normKey(c.organisation);
      if (cnk === nk && (!ok || cok === ok || cok.includes(ok) || ok.includes(cok))) return true;
      if (ok && cok === ok && nk.length >= 4 && cnk.startsWith(nk[0])) {
        const partsA = stripHonorifics(name).toLowerCase().split(/\s+/);
        const partsB = stripHonorifics(c.name).toLowerCase().split(/\s+/);
        if (partsA.length >= 2 && partsB.length >= 2) {
          if (partsA[partsA.length - 1] === partsB[partsB.length - 1] && partsA[0][0] === partsB[0][0]) return true;
          if (partsA[0] === partsB[0] && partsA[partsA.length - 1][0] === partsB[partsB.length - 1][0]) return true;
        }
      }
      return false;
    });
  };

  const seenEmailsInBatch = new Map();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const commaRichLines = lines.filter((l) => (l.match(/,/g) || []).length >= 2).length;
  const isUnstructured = commaRichLines < Math.max(2, Math.floor(lines.length * 0.4));

  if (isUnstructured) {
    const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    for (const block of blocks) {
      if (/^contacts from/i.test(block)) continue;
      const emailMatch = block.match(/[^\s@,"'<>]+@[^\s@,"'<>]+\.[^\s@,"'<>]{2,}/);
      const email = emailMatch ? emailMatch[0].toLowerCase() : '';
      const lower = block.toLowerCase();

      if (/stop sending|opt[- ]?out|unsubscribe|do not invite|remove from/.test(lower)) {
        const existing = findByEmail(email);
        if (existing) {
          actions.push({
            actionType: 'opt_out',
            contactId: existing.id,
            title: `Stop sending invites to ${existing.name}`,
            reason: 'Contact asked to be removed from event invitations.',
            confidence: 0.96,
            proposed: {
              id: existing.id,
              name: existing.name,
              organisation: existing.organisation,
              email: existing.email,
              preferences: { ...existing.preferences, eventInvites: false, doNotInvite: true },
              notes: [existing.notes, 'Asked to stop sending event invites.'].filter(Boolean).join(' '),
            },
          });
        }
        continue;
      }

      if (/retired|left|resigned|replaced|replacement/.test(lower)) {
        const nameHint = block.split(',')[0].trim();
        const existing = findByEmail(email) || existingContacts.find((c) => normKey(c.name) === normKey(nameHint));
        const replMatch = block.match(/replacement\s+is\s+([A-Za-z.\s]+?)(?:,|\.|;|$)/i);
        const replacementName = replMatch ? replMatch[1].trim() : '';

        if (existing) {
          actions.push({
            actionType: 'role_change',
            contactId: existing.id,
            title: `Mark ${existing.name} as Retired (${existing.organisation})`,
            reason: `Notes state ${existing.name} retired.${replacementName ? ` Replacement is ${replacementName} (email needed).` : ''}`,
            confidence: 0.94,
            proposed: {
              id: existing.id,
              name: existing.name,
              organisation: existing.organisation,
              status: 'Retired',
              notes: [existing.notes, block].filter(Boolean).join(' '),
            },
          });
        }
        if (replacementName) {
          actions.push({
            actionType: 'add',
            title: `Add ${replacementName} (${existing?.organisation || 'Media'}) - Needs Email`,
            reason: `Named as replacement for ${existing?.name || 'departed contact'}; email not yet available.`,
            confidence: 0.88,
            proposed: {
              name: replacementName,
              designation: existing?.designation || 'Editor',
              organisation: existing?.organisation || 'South Trade Weekly',
              email: '',
              type: existing?.type || 'Media',
              city: existing?.city || '',
              status: 'Needs Email',
              addedBy: teamSource,
              notes: `Replaced ${existing?.name || 'previous contact'}. Ask ${teamSource} for email.`,
            },
          });
        }
        continue;
      }

      if (/please use|old one is not checked|new mail|use this email/.test(lower) && email) {
        const namePart = block.split(',')[0].trim();
        const existing = existingContacts.find((c) => normKey(c.name) === normKey(namePart));
        if (existing) {
          actions.push({
            actionType: 'update',
            contactId: existing.id,
            title: `Update email for ${existing.name} (${existing.organisation})`,
            reason: `Old email (${existing.email}) is not checked. Switching primary email to ${email}.`,
            confidence: 0.95,
            proposed: {
              id: existing.id,
              email,
              secondaryEmails: [...new Set([...(existing.secondaryEmails || []), existing.email])].filter(Boolean),
              notes: [existing.notes, 'Confirmed new preferred email from team notes.'].filter(Boolean).join(' '),
            },
          });
          continue;
        }
      }

      if (email && findByEmail(email)) {
        const existing = findByEmail(email);
        const promoMatch = block.match(/is\s+([A-Za-z\s&]+?)\s+now/i);
        const newDesig = promoMatch ? promoMatch[1].trim() : existing.designation;
        actions.push({
          actionType: 'update',
          contactId: existing.id,
          title: `Update role for ${existing.name}: ${existing.designation} -> ${newDesig}`,
          reason: `Team notes mention updated title (${newDesig}).`,
          confidence: 0.93,
          proposed: {
            id: existing.id,
            designation: newDesig,
            notes: [existing.notes, `Role updated from ${teamSource} notes.`].filter(Boolean).join(' '),
          },
        });
        continue;
      }

      if (email) {
        const cleanLines = block
          .replace(/^"|"$/g, '')
          .split(/\r?\n/)
          .map((l) => l.replace(/^(--|warm regards,?)\s*/i, '').trim())
          .filter(Boolean);
        let name = '';
        let designation = '';
        let organisation = '';

        const fromMatch = block.match(/^([A-Z][a-z]+\s+[A-Z][a-z]+)\s+from\s+([^(]+?)(?:\(([^)]+)\))?\s+[^\s@]+@/);
        if (fromMatch) {
          name = fromMatch[1].trim();
          organisation = fromMatch[2].trim();
          designation = fromMatch[3] ? fromMatch[3].trim() : 'Contact';
        } else if (cleanLines.length >= 2) {
          name = cleanLines[0].replace(/^"|"$/g, '').trim();
          const roleLine = cleanLines[1];
          if (roleLine.includes('|')) {
            const [d, o] = roleLine.split('|').map((x) => x.trim());
            designation = d;
            organisation = o;
          } else if (roleLine.includes(',')) {
            const [d, o] = roleLine.split(',').map((x) => x.trim());
            designation = d;
            organisation = o;
          } else {
            designation = roleLine;
          }
        }

        if (name) {
          actions.push({
            actionType: 'add',
            title: `Add ${toTitleCase(name)} (${organisation || 'New Organisation'})`,
            reason: `Extracted from ${teamSource} notes.`,
            confidence: 0.91,
            proposed: {
              name: toTitleCase(name),
              designation: designation || 'Media Contact',
              organisation: organisation || 'External Partner',
              email,
              type: inferType(organisation, designation, teamSource),
              city: '',
              status: 'Active',
              addedBy: teamSource,
              notes: `Imported from ${fileName || 'team notes'}.`,
            },
          });
        }
      }
    }
  } else {
    let headerIdx = -1;
    let headers = [];
    for (let i = 0; i < Math.min(4, lines.length); i += 1) {
      const cols = parseCsvLine(lines[i]).map((c) => c.toLowerCase());
      if (cols.some((c) => /^(person|name|co\.?|organisation|role|desig|mail id|email)$/.test(c))) {
        headerIdx = i;
        headers = cols;
        break;
      }
    }

    const dataLines = headerIdx >= 0 ? lines.slice(headerIdx + 1) : lines;

    for (const line of dataLines) {
      const cols = parseCsvLine(line);
      if (cols.every((c) => !c)) continue;

      let name = '';
      let org = '';
      let desig = '';
      let email = '';
      let remarks = '';

      if (headerIdx >= 0) {
        const getCol = (patterns) => {
          const idx = headers.findIndex((h) => patterns.some((p) => h.includes(p)));
          return idx >= 0 ? cleanText(cols[idx] || '') : '';
        };
        name = getCol(['person', 'name']);
        org = getCol(['co.', 'organisation', 'organization', 'company']);
        desig = getCol(['desig', 'role', 'title']);
        email = getCol(['mail', 'email']);
        remarks = getCol(['remark', 'note']);
      } else {
        const emailIdx = cols.findIndex((c) => isEmail(c) || looksLikeBrokenEmail(c));
        if (emailIdx >= 0) email = cleanText(cols[emailIdx]);
        const remaining = cols.filter((_, idx) => idx !== emailIdx);
        const orgIdx = remaining.findIndex((c) =>
          /metro|corporation|buses|department|transport|tickets|ferry|app|services|board|ministry/i.test(c)
        );
        if (orgIdx >= 0) {
          org = cleanText(remaining[orgIdx]);
          const rest = remaining.filter((_, i) => i !== orgIdx);
          const remIdx = rest.findIndex((c) =>
            /took over|vacant|personal|pls check|left|retired|whatsapp/i.test(c)
          );
          if (remIdx >= 0) {
            remarks = cleanText(rest[remIdx]);
            rest.splice(remIdx, 1);
          }
          const desigIdx = rest.findIndex((c) =>
            /managing director|commissioner|general manager|joint secretary|founder|co-founder|director|dir ops|chief engineer/i.test(c)
          );
          if (desigIdx >= 0) {
            desig = cleanText(rest[desigIdx]);
            rest.splice(desigIdx, 1);
          }
          name = cleanText(rest[0] || '');
        } else {
          org = cleanText(remaining[0] || '');
          name = cleanText(remaining[1] || '');
          desig = cleanText(remaining[2] || '');
          remarks = cleanText(remaining[3] || '');
        }
      }

      const people = [];
      if (name.includes('/') && email.includes(',')) {
        const names = name.split('/').map((x) => x.trim());
        const desigs = desig.split('/').map((x) => x.trim());
        const emails = email.split(',').map((x) => x.trim());
        for (let k = 0; k < names.length; k += 1) {
          people.push({
            name: toTitleCase(names[k]),
            org,
            desig: desigs[k] || desig,
            email: emails[k] || '',
            remarks: 'Split from combined cell (2 people in one row).',
          });
        }
      } else {
        people.push({ name: toTitleCase(name), org, desig, email, remarks });
      }

      for (const p of people) {
        const emailLower = cleanText(p.email).toLowerCase();
        const remLower = p.remarks.toLowerCase();

        if (emailLower && seenEmailsInBatch.has(emailLower)) {
          const prev = seenEmailsInBatch.get(emailLower);
          if (!prev.proposed.organisation && p.org) prev.proposed.organisation = p.org;
          warnings.push(`Merged duplicate row inside upload for ${p.name || emailLower} (${emailLower}).`);
          continue;
        }

        const sameNameInBatch = actions.find(
          (a) => a.proposed?.name && normKey(a.proposed.name) === normKey(p.name) && normKey(a.proposed.organisation) === normKey(p.org)
        );
        if (sameNameInBatch && p.email && p.email !== sameNameInBatch.proposed.email) {
          sameNameInBatch.proposed.secondaryEmails = [
            ...(sameNameInBatch.proposed.secondaryEmails || []),
            emailLower,
          ];
          sameNameInBatch.reason += ` Also saved secondary email (${emailLower}).`;
          warnings.push(`Combined work and personal emails for ${p.name} into one record.`);
          continue;
        }

        if (!p.name && p.org) {
          const existingByEmail = emailLower ? findByEmail(emailLower) : null;
          const existingByOrgRole = existingContacts.find(
            (c) =>
              normKey(c.organisation) === normKey(p.org) &&
              (!p.desig || normKey(c.designation).includes(normKey(p.desig).slice(0, 8)))
          );
          if (/vacant|pls check/.test(remLower) && existingByEmail) {
            actions.push({
              actionType: 'role_change',
              contactId: existingByEmail.id,
              title: `Verify vacant post: ${p.org} (${p.desig})`,
              reason: `Current record lists ${existingByEmail.name} (${existingByEmail.designation}). Team notes ask to check if post is vacant.`,
              confidence: 0.92,
              proposed: {
                id: existingByEmail.id,
                status: 'Vacant Post',
                notes: [existingByEmail.notes, 'Transit team flagged post as possibly vacant; verify successor.'].filter(Boolean).join(' '),
              },
            });
          } else if (existingByOrgRole) {
            warnings.push(`Matched "${p.org} (${p.desig})" to existing contact ${existingByOrgRole.name}.`);
          } else {
            actions.push({
              actionType: 'add',
              title: `Missing contact to source: ${p.org} (${p.desig || 'Key Role'})`,
              reason: `Requested on ${fileName || 'VIP list'}, but no name or email is on file yet.`,
              confidence: 0.85,
              proposed: {
                name: '',
                designation: p.desig || 'Key Contact',
                organisation: p.org,
                email: emailLower,
                type: inferType(p.org, p.desig, teamSource),
                city: '',
                status: 'Needs Email',
                addedBy: teamSource,
                notes: `Requested in ${fileName || 'VIP list'}. Name and email need to be sourced.`,
              },
            });
          }
          continue;
        }

        const byEmail = emailLower ? findByEmail(emailLower) : null;
        const byNameOrg = findByNameAndOrg(p.name, p.org);

        if (byEmail && p.name && normKey(byEmail.name) !== normKey(p.name)) {
          actions.push({
            actionType: 'role_change',
            contactId: byEmail.id,
            title: `New person in role: ${p.name} replaces ${byEmail.name} at ${p.org}`,
            reason: `Shared email ${emailLower} now belongs to ${p.name}${p.remarks ? ` ("${p.remarks}")` : ''}.`,
            confidence: 0.95,
            proposed: {
              id: byEmail.id,
              name: p.name,
              designation: p.desig || byEmail.designation,
              organisation: p.org || byEmail.organisation,
              email: emailLower,
              status: 'Active',
              notes: `Replaced ${byEmail.name}. ${p.remarks}`.trim(),
            },
          });
          seenEmailsInBatch.set(emailLower, actions[actions.length - 1]);
          continue;
        }

        if ((byEmail || byNameOrg) && /left|moved|now with/.test(remLower)) {
          const target = byEmail || byNameOrg;
          const newOrgMatch = p.remarks.match(/now with\s+([A-Za-z0-9\s&]+?)(?:,|\.|$)/i);
          const newOrg = newOrgMatch ? newOrgMatch[1].trim() : '';
          actions.push({
            actionType: 'role_change',
            contactId: target.id,
            title: `Job move: ${target.name} left ${target.organisation}${newOrg ? ` for ${newOrg}` : ''}`,
            reason: `Remarks say "${p.remarks}". Old email will bounce and should be held back from mailings.`,
            confidence: 0.95,
            proposed: {
              id: target.id,
              status: 'Moved Role',
              organisation: newOrg || target.organisation,
              notes: [target.notes, `Previous org: ${target.organisation}. ${p.remarks}`].filter(Boolean).join(' '),
            },
          });
          if (emailLower) seenEmailsInBatch.set(emailLower, actions[actions.length - 1]);
          continue;
        }

        if (byNameOrg) {
          const needsEmailFix = !isEmail(byNameOrg.email) && isEmail(emailLower);
          const hasNewNote = Boolean(p.remarks && !byNameOrg.notes?.includes(p.remarks));
          const isInactiveOrReplaced = ['Moved Role', 'Retired', 'Vacant Post'].includes(byNameOrg.status);

          if (isInactiveOrReplaced) {
            const activeReplacement = existingContacts.find(
              (c) =>
                c.id !== byNameOrg.id &&
                c.status === 'Active' &&
                normKey(c.organisation) === normKey(byNameOrg.organisation)
            );
            warnings.push(
              `Heads up: ${fileName || 'Uploaded file'} still lists ${byNameOrg.name} (${byNameOrg.organisation}), who is marked "${byNameOrg.status}" in the directory.${activeReplacement ? ` Check if ${activeReplacement.name} has taken over.` : ''}`
            );
            continue;
          }

          if (needsEmailFix || hasNewNote) {
            const action = {
              actionType: 'update',
              contactId: byNameOrg.id,
              title: needsEmailFix
                ? `Fix broken email for ${byNameOrg.name} (${byNameOrg.organisation})`
                : `Add note for ${byNameOrg.name} (${byNameOrg.organisation})`,
              reason: needsEmailFix
                ? `Master list had broken email "${byNameOrg.email}". Updating to "${emailLower}".`
                : `New team note: "${p.remarks}".`,
              confidence: 0.95,
              proposed: {
                id: byNameOrg.id,
                ...(needsEmailFix ? { email: emailLower } : {}),
                notes: [byNameOrg.notes, p.remarks].filter(Boolean).join(' '),
              },
            };
            actions.push(action);
            if (emailLower) seenEmailsInBatch.set(emailLower, action);
          } else {
            warnings.push(`Already up to date in directory: ${byNameOrg.name} (${byNameOrg.organisation}).`);
          }
          continue;
        }

        const broken = looksLikeBrokenEmail(emailLower);
        const whatsappOnly = /whatsapp/.test(remLower) || (!emailLower && p.name);
        const action = {
          actionType: 'add',
          title: `Add ${p.name} (${p.org || 'Organisation Needed'})`,
          reason: broken
            ? `New contact, but email "${emailLower}" is missing "@". Flagged for follow-up.`
            : whatsappOnly
              ? `New contact (${p.remarks || 'no email on file'}). Marked as WhatsApp preferred.`
              : `New stakeholder from ${teamSource}.`,
          confidence: broken ? 0.8 : 0.92,
          proposed: {
            name: p.name,
            designation: p.desig || 'Key Contact',
            organisation: p.org || '',
            email: emailLower,
            secondaryEmails: [],
            type: inferType(p.org, p.desig, teamSource),
            city: '',
            status: whatsappOnly || broken ? 'Needs Email' : 'Active',
            preferredChannel: /whatsapp/.test(remLower) ? 'WhatsApp' : 'Email',
            addedBy: teamSource,
            notes: p.remarks || `Imported from ${fileName || teamSource}.`,
          },
        };
        actions.push(action);
        if (emailLower) seenEmailsInBatch.set(emailLower, action);
      }
    }
  }

  return {
    summary: `Reviewed ${fileName || 'your upload'}: found ${actions.length} proposed change${actions.length === 1 ? '' : 's'} and ${warnings.length} note${warnings.length === 1 ? '' : 's'}. Review and tick what you want to save.`,
    actions,
    warnings,
  };
}

export function fallbackCrmHygiene({ contacts = [] }) {
  const issues = [];
  const teamPings = {};

  const addPing = (team, line) => {
    const key = team || "CEO's office";
    if (!teamPings[key]) teamPings[key] = [];
    teamPings[key].push(line);
  };

  for (const c of contacts) {
    if (c.email && !isEmail(c.email)) {
      const hasMulti = c.email.includes(',');
      issues.push({
        id: `issue-email-${c.id}`,
        contactId: c.id,
        severity: 'High',
        category: hasMulti ? 'Multiple Emails in One Cell' : 'Broken Email',
        title: `${c.name || c.organisation}: "${c.email}"`,
        detail: hasMulti
          ? 'Two email addresses are combined in one field. Split into primary and secondary so mailings work cleanly.'
          : 'This address is missing "@" or has a typo and will bounce.',
        autoFixLabel: hasMulti ? 'Split into Primary & Secondary' : null,
        fixPatch: hasMulti
          ? {
              email: c.email.split(',')[0].trim(),
              secondaryEmails: c.email.split(',').slice(1).map((x) => x.trim()).filter(Boolean),
            }
          : null,
      });
      if (!hasMulti) addPing(c.addedBy, `Confirm correct email for ${c.name} (${c.organisation}) - current entry "${c.email}" is invalid.`);
    }

    if (!c.name || !c.name.trim()) {
      issues.push({
        id: `issue-name-${c.id}`,
        contactId: c.id,
        severity: 'Medium',
        category: 'Missing Person Name',
        title: `${c.organisation} (${c.email || 'no email'})`,
        detail: 'Listed with a generic inbox or role only. Adding a named person improves response rates.',
        autoFixLabel: null,
        fixPatch: null,
      });
      addPing(c.addedBy, `Share a named point of contact for ${c.organisation} (currently only ${c.email || 'role'} is listed).`);
    }

    if (
      c.type === 'Government' &&
      /cold chain|foods|grocers|logistics|tech|apps|stores|payments/i.test(c.organisation || '')
    ) {
      issues.push({
        id: `issue-type-${c.id}`,
        contactId: c.id,
        severity: 'Medium',
        category: 'Wrong Stakeholder Type',
        title: `${c.name} (${c.organisation}) is tagged as Government`,
        detail: `${c.organisation} is a private industry business, not a government body. This could put them on official ministry letter lists by mistake.`,
        autoFixLabel: 'Change Type to Industry',
        fixPatch: { type: 'Industry', rawType: 'Industry' },
      });
    }

    if (c.rawType && c.rawType !== c.type) {
      issues.push({
        id: `issue-label-${c.id}`,
        contactId: c.id,
        severity: 'Low',
        category: 'Inconsistent Label',
        title: `${c.name || c.organisation}: "${c.rawType}" -> "${c.type}"`,
        detail: 'Standardise the label so filters and mailing lists do not split the same group.',
        autoFixLabel: `Standardise to ${c.type}`,
        fixPatch: { rawType: c.type },
      });
    }

    if (/till\s+[a-z]+\s+202[0-5]/i.test(c.designation || '') || c.status === 'Vacant Post' || c.status === 'Moved Role') {
      issues.push({
        id: `issue-role-${c.id}`,
        contactId: c.id,
        severity: 'High',
        category: 'Role Change / Vacant Post',
        title: `${c.name} (${c.organisation}) - ${c.designation}`,
        detail: 'Tenure has ended or person has moved. Confirm the current incumbent before sending official letters.',
        autoFixLabel: c.status !== 'Vacant Post' ? 'Mark Vacant Post' : null,
        fixPatch: c.status !== 'Vacant Post' ? { status: 'Vacant Post' } : null,
      });
      addPing(c.addedBy, `Confirm who currently holds the ${c.designation} role at ${c.organisation} (was ${c.name}).`);
    }
  }

  const byEmail = new Map();
  const byName = new Map();
  for (const c of contacts) {
    const em = cleanText(c.email).toLowerCase();
    if (em && isEmail(em)) {
      if (!byEmail.has(em)) byEmail.set(em, []);
      byEmail.get(em).push(c);
    }
    const nk = normKey(c.name);
    if (nk) {
      if (!byName.has(nk)) byName.set(nk, []);
      byName.get(nk).push(c);
    }
  }

  for (const [em, group] of byEmail.entries()) {
    if (group.length > 1) {
      const [first, second] = group;
      issues.push({
        id: `issue-multihat-${first.id}-${second.id}`,
        contactId: first.id,
        mergeTargetId: second.id,
        severity: 'Medium',
        category: 'Person With Two Roles',
        title: `${first.name} appears twice with ${em}`,
        detail: `Listed as ${first.designation} (${first.organisation}) and ${second.designation} (${second.organisation}). Combine into one record while keeping both roles.`,
        autoFixLabel: 'Combine & Keep Both Roles',
        fixPatch: {
          additionalRoles: [
            ...(first.additionalRoles || []),
            { designation: second.designation, organisation: second.organisation, type: second.type },
          ],
        },
      });
    }
  }

  for (const [, group] of byName.entries()) {
    if (group.length > 1) {
      const uniqueEmails = new Set(group.map((g) => cleanText(g.email).toLowerCase()));
      if (uniqueEmails.size > 1) {
        const sameCity = group[0].city && group[0].city === group[1].city;
        if (sameCity) {
          issues.push({
            id: `issue-namesake-${group[0].id}-${group[1].id}`,
            contactId: group[0].id,
            severity: 'Medium',
            category: 'Possible Duplicate (Check First)',
            title: `Two entries for ${group[0].name} in ${group[0].city}`,
            detail: `One at ${group[0].organisation} (${group[0].email}) and one at ${group[1].organisation} (${group[1].email}). Do not auto-merge: confirm if she changed jobs or if they are two different people.`,
            autoFixLabel: null,
            fixPatch: null,
          });
          addPing(group[0].addedBy, `Quick check: Is ${group[0].name} at ${group[0].organisation} the same person as ${group[1].name} at ${group[1].organisation} (both ${group[0].city})?`);
        }
      }
    }
  }

  const followUpMessages = Object.entries(teamPings).map(([team, items]) => ({
    team,
    itemCount: items.length,
    message: `Hi ${team},\n\nWe are refreshing the ONDC Stakeholder Directory ahead of the next quarterly mailing. Could you help confirm these ${items.length} quick item(s)?\n\n${items.map((it, idx) => `${idx + 1}. ${it}`).join('\n')}\n\nJust reply here or drop the update in the Quick Drop form. Thanks!\nMD & CEO's Office`,
  }));

  const highCount = issues.filter((i) => i.severity === 'High').length;
  return {
    summary: `Found ${issues.length} item${issues.length === 1 ? '' : 's'} to review (${highCount} high priority) and prepared ${followUpMessages.length} short team verification message${followUpMessages.length === 1 ? '' : 's'}.`,
    issues: issues.slice(0, 30),
    followUpMessages,
  };
}

export function fallbackCrmAudience({ prompt = '', contacts = [], mailingType = 'Quarterly Newsletter' }) {
  const q = String(prompt || '').toLowerCase();

  const wantedTypes = [];
  if (/gov|ministry|secretary|public|policy|metro|transit/.test(q)) wantedTypes.push('Government');
  if (/\bnp\b|network participant|seller|retail|logistics|fintech|mobility|startup/.test(q)) wantedTypes.push('Network Participant');
  if (/board|director/.test(q)) wantedTypes.push('Board');
  if (/invest|vc|venture|capital/.test(q)) wantedTypes.push('Investor');
  if (/media|press|editor|journalist|news/.test(q)) wantedTypes.push('Media');
  if (/industry|chamber|association|bank/.test(q)) wantedTypes.push('Industry');
  if (/academic|research/.test(q)) wantedTypes.push('Academic');

  const knownCities = [...new Set(contacts.map((c) => c.city).filter(Boolean))];
  const wantedCities = knownCities.filter((city) => q.includes(city.toLowerCase()));

  const wantedTeams = [];
  if (/transit|metro|bus|ferry/.test(q)) wantedTeams.push('transit');
  if (/retail|kirana|grocery/.test(q)) wantedTeams.push('retail');
  if (/logistics|fleet|cold chain/.test(q)) wantedTeams.push('logistics');
  if (/finance|lending|insurance|bank|payment/.test(q)) wantedTeams.push('finance');

  const matched = contacts.filter((c) => {
    if (wantedTypes.length > 0 && !wantedTypes.includes(c.type)) return false;
    if (wantedCities.length > 0 && !wantedCities.includes(c.city)) return false;
    if (wantedTeams.length > 0) {
      const hay = `${c.addedBy} ${c.organisation} ${c.designation}`.toLowerCase();
      if (!wantedTeams.some((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const safeList = [];
  const heldBack = [];

  for (const c of matched) {
    if (c.preferences?.doNotInvite && mailingType === 'Event Invitations') {
      heldBack.push({ id: c.id, name: c.name, organisation: c.organisation, email: c.email, reason: 'Asked not to receive event invitations (opted out).' });
    } else if (c.status !== 'Active') {
      heldBack.push({ id: c.id, name: c.name || c.organisation, organisation: c.organisation, email: c.email, reason: `Status is "${c.status}" (held back to avoid a bounce).` });
    } else if (!isEmail(c.email)) {
      heldBack.push({ id: c.id, name: c.name || c.organisation, organisation: c.organisation, email: c.email || '(No email)', reason: c.preferredChannel === 'WhatsApp' ? 'WhatsApp only (no email on file).' : 'Email address is invalid or missing.' });
    } else {
      safeList.push(c);
    }
  }

  const subjectMap = {
    'Quarterly Newsletter': 'ONDC Pulse FY 2026-27: Quarterly Update from the MD & CEO',
    'Official Letters': 'Update from ONDC: Priority Initiatives and Upcoming Review',
    'Event Invitations': 'Invitation: ONDC Stakeholder Roundtable with MD & CEO',
  };

  const draftSubject = subjectMap[mailingType] || 'Update from ONDC MD & CEO Office';
  const draftBody = `Dear Colleagues,

Thank you for your continued support in building open, interoperable digital commerce across India.

We are sharing our latest update from ONDC covering recent milestones across Retail, Logistics, Public Transit, and Financial Services. Your partnership and feedback remain central to how we prioritise work on the ground.

Please reply directly to this email if you would like to schedule a brief catch-up with our team or update the right point of contact from your organisation.

Warm regards,
MD & CEO's Office
Open Network for Digital Commerce (ONDC)`;

  return {
    summary: `Built a clean send list of ${safeList.length} contact${safeList.length === 1 ? '' : 's'} for ${mailingType}. Held back ${heldBack.length} record${heldBack.length === 1 ? '' : 's'} to prevent bounces or unwanted invites.`,
    selectedIds: safeList.map((c) => c.id),
    heldBack,
    draftSubject,
    draftBody,
  };
}
