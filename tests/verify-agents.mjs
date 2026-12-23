// Automated verification suite for ONDC MD & CEO's Office Workspace (Program Tracker + Stakeholder Directory).
import assert from 'node:assert/strict';
import healthHandler from '../api/health.js';
import intakeHandler from '../api/agent/intake.js';
import chaserHandler from '../api/agent/chaser.js';
import riskRadarHandler from '../api/agent/risk-radar.js';
import prereadHandler from '../api/agent/preread.js';
import crmIngestHandler from '../api/agent/crm-ingest.js';
import crmHygieneHandler from '../api/agent/crm-hygiene.js';
import crmAudienceHandler from '../api/agent/crm-audience.js';
import { SEED_TASKS, SAMPLE_MOM_SCENARIOS } from '../src/data/ondcSeed.js';
import { SEED_CONTACTS, SAMPLE_TEAM_FILES } from '../src/data/crmSeed.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

async function runTests() {
  console.log("Running ONDC MD & CEO's Office Workspace Verification Suite...\n");

  // 1. Health check
  {
    const res = createMockRes();
    await healthHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal('apiKey' in res.body, false, 'Health endpoint must never leak API keys');
    console.log(`✓ [PASS] 1/10 /api/health -> mode=${res.body.mode}, model=${res.body.model}`);
  }

  // 2. Program Tracker: Meeting Notes Intake
  {
    const res = createMockRes();
    await intakeHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.1' },
        body: {
          rawText: SAMPLE_MOM_SCENARIOS[1].text,
          source: SAMPLE_MOM_SCENARIOS[1].source,
          existingTasks: SEED_TASKS,
        },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.summary.length > 10);
    assert.ok(res.body.newTasks.length >= 2, 'Expected at least 2 new extracted tasks');
    assert.ok(res.body.taskUpdates.length >= 1, 'Expected at least 1 priority-churn update detected');
    console.log(
      `✓ [PASS] 2/10 /api/agent/intake -> ${res.body.newTasks.length} new tasks, ${res.body.taskUpdates.length} updates (${res.body.engine})`
    );
  }

  // 3. Program Tracker: Follow-Up Nudges
  {
    const res = createMockRes();
    await chaserHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.2' },
        body: { mode: 'generate_nudges', tasks: SEED_TASKS },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.nudges.length >= 3, 'Expected stale/blocked nudges from seed dataset');
    console.log(`✓ [PASS] 3/10 /api/agent/chaser (nudges) -> ${res.body.nudges.length} nudges (${res.body.engine})`);
  }

  // 4. Program Tracker: Owner Reply Parser
  {
    const res = createMockRes();
    const target = SEED_TASKS.find((t) => t.id === 'LOG-02');
    await chaserHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.3' },
        body: {
          mode: 'parse_reply',
          task: target,
          replyText: 'Production IPs are whitelisted now, waiting on CEO Vibhor sign-off on SLA addendum.',
        },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.proposedBucket, 'CEO');
    assert.equal(res.body.proposedStatus, 'Waiting on CEO');
    console.log(
      `✓ [PASS] 4/10 /api/agent/chaser (reply parser) -> routed LOG-02 to ${res.body.proposedBucket} (${res.body.engine})`
    );
  }

  // 5. Program Tracker: Dependency & Risk Check
  {
    const res = createMockRes();
    await riskRadarHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.4' },
        body: { tasks: SEED_TASKS },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.risks.length >= 3, 'Expected dependency cascades & CEO bottlenecks detected');
    console.log(`✓ [PASS] 5/10 /api/agent/risk-radar -> ${res.body.risks.length} risks (${res.body.engine})`);
  }

  // 6. Program Tracker: Weekly Review Brief
  {
    const res = createMockRes();
    await prereadHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.5' },
        body: { tasks: SEED_TASKS, focusVertical: 'All Verticals' },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.brief, 'Expected structured brief object');
    assert.ok(res.body.brief.executiveSummary.length > 40, 'Expected executive summary');
    assert.ok(Array.isArray(res.body.brief.ceoDecisions), 'Expected ceoDecisions list');
    console.log(
      `✓ [PASS] 6/10 /api/agent/preread -> brief ready (${res.body.brief.ceoDecisions.length} CEO decisions, ${res.body.engine})`
    );
  }

  // 7. Stakeholder Directory: Import & Match (Retail Excel with multi-person cell & job move)
  {
    const retailSample = SAMPLE_TEAM_FILES[0];
    const res = createMockRes();
    await crmIngestHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.6' },
        body: {
          rawText: retailSample.rawText,
          fileName: retailSample.fileName,
          teamSource: retailSample.teamSource,
          existingContacts: SEED_CONTACTS,
        },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.actions) && res.body.actions.length >= 5, 'Expected parsed Retail contact actions');
    const hasSplit = res.body.actions.some((a) => /Ayesha Siddiqui/i.test(a.title || a.proposed?.name || ''));
    const hasMove = res.body.actions.some((a) => a.actionType === 'role_change');
    assert.ok(hasSplit, 'Expected multi-person Zariya Stores cell to be split');
    assert.ok(hasMove, 'Expected Kavita Menon job move to be flagged');
    console.log(
      `✓ [PASS] 7/10 /api/agent/crm-ingest (Retail) -> ${res.body.actions.length} proposed changes (${res.body.engine})`
    );
  }

  // 8. Stakeholder Directory: Import & Match (Marketing free-text notes & opt-out)
  {
    const mktSample = SAMPLE_TEAM_FILES[2];
    const res = createMockRes();
    await crmIngestHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.7' },
        body: {
          rawText: mktSample.rawText,
          fileName: mktSample.fileName,
          teamSource: mktSample.teamSource,
          existingContacts: SEED_CONTACTS,
        },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    const hasOptOut = res.body.actions.some((a) => a.actionType === 'opt_out');
    assert.ok(hasOptOut, 'Expected Ananya Ghosh opt-out to be detected from free-text notes');
    console.log(
      `✓ [PASS] 8/10 /api/agent/crm-ingest (Marketing notes) -> ${res.body.actions.length} proposed changes, opt-out caught (${res.body.engine})`
    );
  }

  // 9. Stakeholder Directory: Data Check (Hygiene audit + team check-in drafts)
  {
    const res = createMockRes();
    await crmHygieneHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.8' },
        body: { contacts: SEED_CONTACTS },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.issues) && res.body.issues.length >= 5, 'Expected baseline data issues detected');
    assert.ok(Array.isArray(res.body.followUpMessages) && res.body.followUpMessages.length >= 2, 'Expected team check-in messages');
    console.log(
      `✓ [PASS] 9/10 /api/agent/crm-hygiene -> ${res.body.issues.length} findings, ${res.body.followUpMessages.length} team pings (${res.body.engine})`
    );
  }

  // 10. Stakeholder Directory: Safe Mailing List & Bounce/Opt-Out Guardrail
  {
    const contactsWithOptOut = SEED_CONTACTS.map((c) =>
      c.id === 'C018'
        ? { ...c, preferences: { ...c.preferences, eventInvites: false, doNotInvite: true } }
        : c
    );
    const res = createMockRes();
    await crmAudienceHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.9' },
        body: {
          prompt: 'All active contacts across ONDC for an upcoming roundtable',
          mailingType: 'Event Invitations',
          contacts: contactsWithOptOut,
        },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.selectedIds) && res.body.selectedIds.length > 20, 'Expected safe send list');
    assert.equal(res.body.selectedIds.includes('C018'), false, 'Opted-out contact C018 must never be in Event Invitations');
    assert.equal(res.body.selectedIds.includes('C033'), false, 'Invalid email C033 must be held back');
    assert.ok(res.body.heldBack.length >= 3, 'Expected safety check to hold back risky contacts');
    console.log(
      `✓ [PASS] 10/10 /api/agent/crm-audience -> ${res.body.selectedIds.length} safe recipients, ${res.body.heldBack.length} held back (${res.body.engine})`
    );
  }

  console.log('\nALL 10 ASSISTANT & API CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
