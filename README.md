# ONDC MD & CEO's Office Workspace

[![CI](https://github.com/deepstratAI/ondc-ceo-office-os/actions/workflows/ci.yml/badge.svg)](https://github.com/deepstratAI/ondc-ceo-office-os/actions/workflows/ci.yml)
[![Live App](https://img.shields.io/badge/Live%20App-Vercel-0F2942?logo=vercel)](https://ondc-ceo-office-os.vercel.app/)

A working workspace built for ONDC's MD & CEO's Office covering two daily workflows in one place:

* **Program Tracker:** [ondc-ceo-office-os.vercel.app/tracker](https://ondc-ceo-office-os.vercel.app/tracker)
* **Stakeholder Directory:** [ondc-ceo-office-os.vercel.app/stakeholders](https://ondc-ceo-office-os.vercel.app/stakeholders)

---

## 1. Program Tracker

Most internal trackers lose trust within a month for three practical reasons: logging updates from meetings takes too much manual work, parked items sit open until numbers stop making sense, and urgent CEO decisions get buried inside vertical sheets.

* **Three Ownership Lanes:** Separates **Initiative Teams** (vertical deliverables), **MD & CEO's Office** (board decks, ministry briefs, newsletters), and the **CEO Queue** (only approvals, meetings, and inputs requiring Vibhor Jain). Approving an item in the CEO Queue logs the decision and unblocks waiting team tasks automatically.
* **Priority Hygiene & Audit Trail:** Every task carries an explicit state (`Active`, `At Risk`, `Blocked`, `Waiting on CEO`, `Deprioritised`, `Obsolete`, or `Completed`) with a dated change log so shifted priorities are recorded rather than deleted.
* **Four Human-in-the-Loop AI Assistants:**
  1. **Meeting Notes Intake:** Turns pasted review notes or chat threads into new tasks and status updates with a checkbox preview before saving.
  2. **Follow-Up & Replies:** Flags overdue or blocked items, drafts polite check-ins, and parses short owner replies into tracker updates.
  3. **Risk & Dependency Check:** Surfaces cross-vertical blockers where one team's delay affects another vertical's milestone.
  4. **Weekly Review Brief (PDF):** Compiles the live tracker into a formatted A4 PDF brief for leadership reviews.
* **Offline Sharing:** Exports a 3-tab Excel workbook (`Start Here - Guide`, `Program Tracker`, and `CEO Queue & Escalations`).

---

## 2. Stakeholder Directory

ONDC's MD & CEO's Office stays in touch with thousands of contacts across government, network participants, the Board, investors, industry, and media. Keeping lists accurate breaks down when teams keep separate spreadsheets in incompatible formats and role changes surface only when an email bounces.

* **Import & Match (Any Format):** Upload Excel (`.xlsx`), headerless or shifted CSVs, or paste raw meeting notes and email signatures. The assistant splits multi-person cells, spots role turnovers on shared role emails, flags job moves and retirements, fixes broken emails, and records opt-outs, showing a checkbox review before anything saves.
* **Data Check & Team Check-Ins:** Audits the live directory for invalid or combined emails, wrong stakeholder types, vacant posts, dual-hat roles (combining roles without losing affiliations), and same-city namesakes (flagged for human review rather than auto-merged). Drafts short check-in messages grouped by internal team.
* **Safe Mailing Lists:** Describe who you want to reach for **Quarterly Newsletters**, **Official Letters**, or **Event Invitations**. Automatically holds back departed contacts, invalid emails, WhatsApp-only contacts, and opt-outs, exporting a 2-tab Excel workbook (`Safe Send List` + `Held Back (Safety Check)`) alongside a copy-ready cover note.
* **20-Second Team Quick Drop:** Lets vertical and field teams paste a quick two-line update after a meeting without opening a spreadsheet.

---

## Try It Live in 60 Seconds

1. **Test the Program Tracker:** Open `/tracker`, go to **CEO Queue**, and approve a pending item to watch dependent vertical tasks update live. Then open **AI Assistants (4)** to test Meeting Notes Intake or download a Weekly Review Brief PDF.
2. **Test the Stakeholder Directory:** Open `/stakeholders`, go to **Data Check & Quick Drop**, and click **Run Data Check** to fix real issues in the 60-contact baseline in one click.
3. **Test Messy File Ingestion:** Switch to **Import & Match** and click any of the 4 pre-loaded ONDC sample team files (Retail Q3 Excel, headerless Transit CSV, Marketing notes, or CEO's Office VIP list), or upload your own file.
4. **Test Mailing Safety:** Open **Mailing Lists**, pick **Event Invitations (Media & Partners)**, and inspect the **Held Back by Safety Check** panel.

---

## Architecture

```text
React 19 + Vite + Tailwind CSS v4 (Frontend)
        │
        ▼
Vercel Serverless API Routes (/api/agent/*)
  ├── Program Tracker: intake · chaser · risk-radar · preread
  └── Stakeholder Directory: crm-ingest · crm-hygiene · crm-audience
        │
        ├── Live AI: Google Gemini 2.5 Flash (server-side GEMINI_API_KEY)
        └── Resilient Fallback: Deterministic local assistant if offline/throttled
```

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your `GEMINI_API_KEY` (optional: the app runs in local fallback mode without a key).
3. Start the local workspace:
   ```bash
   npm run dev
   ```
4. Run the automated verification suite (10 checks across both modules):
   ```bash
   npm run test:agents
   ```

---

## License

MIT License. See [LICENSE](./LICENSE).
