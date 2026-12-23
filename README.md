# ONDC MD & CEO's Office Workspace

A working prototype built to keep cross-vertical initiatives on track and turn raw meeting notes into leadership-ready decisions, Excel workbooks, and weekly PDF briefs.

---

## Approach & Core Design Choices

Most internal trackers fail within a month for three practical reasons: updating them takes too much manual effort, parked tasks linger in "In Progress" until leadership stops trusting the sheet, and urgent CEO approvals get buried among routine team deliverables.

This workspace addresses those three failure modes directly:

1. **Three Clear Ownership Lanes**
   - **Initiative Teams:** Deliverables owned by vertical leads (Retail, Logistics, Transit & Tourism, Financial Services, Tech) that the Office follows up on until closure.
   - **MD & CEO's Office:** Direct office workstreams (board decks, ministry notes, parliamentary responses, newsletters, compliance audits).
   - **CEO Queue:** A focused triage view containing only approvals, high-priority meetings, and strategic inputs requiring Vibhor Jain. Approving an item automatically logs the decision and clears blocked downstream team tasks.

2. **Explicit Priority Hygiene (No Silent Drops)**
   - Priorities shift weekly. Rather than deleting tasks or leaving them stale, every item moves cleanly through `Active`, `At Risk`, `Blocked`, `Waiting on CEO`, `Deprioritised`, `Obsolete`, or `Completed`, with an immutable audit trail recording who changed what and why.

3. **Human-in-the-Loop AI Assistants**
   - **Meeting Notes Intake:** Paste raw notes from reviews, ministry calls, or chat threads. The assistant extracts new items across all 3 lanes and detects status or deadline changes to existing tasks, presenting a checkbox diff before anything is saved.
   - **Follow-Up & Replies:** Identifies overdue, blocked, or stale tasks, drafts polite check-ins, and interprets short replies from owners into proposed status changes or CEO escalations.
   - **Risk & Dependency Check:** Surfaces cross-vertical dependency chains where one team's blocker threatens another vertical's milestone.
   - **Weekly Review Brief (PDF):** Builds a formatted executive review brief on screen and exports a clean, selectable-text A4 PDF (no raw Markdown).

4. **Built for Real-World Sharing**
   - **3-Tab Excel Export (`.xlsx`):** Downloads a structured workbook containing `Start Here - Guide` (a plain-English manual for offline readers), `Program Tracker`, and `CEO Queue & Escalations`.
   - **In-App Quick Guide:** Available anytime from the top bar so the main dashboard stays calm and uncluttered.

---

## Visual Walkthrough

*(Drop your local screenshots into `docs/screenshots/` to populate these views before publishing.)*

| View | Purpose | Screenshot Slot |
| :--- | :--- | :--- |
| **Overview** | Portfolio health by vertical, ownership lane counts, and FY26-27 annual goal progress | `docs/screenshots/overview.png` |
| **Master Tracker & Excel Export** | Multi-facet filtering, inline status updates, slide-over audit drawer, and 3-tab `.xlsx` export | `docs/screenshots/master-tracker.png` |
| **CEO Queue** | Dedicated decision view with 1-click Approve & Unblock cascade | `docs/screenshots/ceo-queue.png` |
| **AI Assistants & PDF Brief** | Meeting Notes Intake diff preview and formatted A4 Weekly Review Brief PDF | `docs/screenshots/weekly-brief-pdf.png` |

---

## Workflow Architecture

```text
Unstructured Inputs (Internal Reviews · Ministry Calls · Chat Threads · Owner Replies)
                                      │
                                      ▼
         ┌────────────────────────────────────────────────────────┐
         │   AI Assistants (Server-Side Gemini 2.5 Flash + Diff)  │
         │   • Meeting Notes Intake   • Follow-Up & Reply Parser  │
         │   • Risk & Dependency Check • Weekly Brief Builder     │
         └────────────────────────────────────────────────────────┘
                                      │  (Human-in-the-Loop Approval)
                                      ▼
         ┌────────────────────────────────────────────────────────┐
         │         Program Tracker (Single Source of Truth)       │
         │  Initiative Teams  ·  MD & CEO's Office  ·  CEO Queue  │
         │     Audit Trail  ·  Cross-Vertical Dependency Map      │
         └────────────────────────────────────────────────────────┘
                          │                            │
                          ▼                            ▼
            3-Tab Excel Workbook (.xlsx)     Executive Review Brief (.pdf)
          (Includes Start Here - Guide tab)   (Formatted A4 Leadership Pack)
```

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your `GEMINI_API_KEY`.
3. Start the local workspace:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`. Run `npm run test:agents` to verify all assistant endpoints.
