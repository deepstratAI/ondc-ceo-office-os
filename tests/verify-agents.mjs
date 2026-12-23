// Automated verification suite for all ONDC Program Tracker AI Agent API handlers.
import assert from 'node:assert/strict';
import healthHandler from '../api/health.js';
import intakeHandler from '../api/agent/intake.js';
import chaserHandler from '../api/agent/chaser.js';
import riskRadarHandler from '../api/agent/risk-radar.js';
import prereadHandler from '../api/agent/preread.js';
import { SEED_TASKS, SAMPLE_MOM_SCENARIOS } from '../src/data/ondcSeed.js';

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
  console.log('Running ONDC MD & CEO Office OS — Agent API Verification Suite...\n');

  // 1. Health check
  {
    const res = createMockRes();
    await healthHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal('apiKey' in res.body, false, 'Health endpoint must never leak API keys');
    console.log(`✓ [PASS] /api/health -> mode=${res.body.mode}, model=${res.body.model}`);
  }

  // 2. Agent 1: MoM Intake + Priority Churn detection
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
      `✓ [PASS] /api/agent/intake -> ${res.body.newTasks.length} new tasks, ${res.body.taskUpdates.length} existing task updates (${res.body.engine})`
    );
  }

  // 3. Agent 2A: Chaser Nudge Generator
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
    console.log(`✓ [PASS] /api/agent/chaser (nudges) -> ${res.body.nudges.length} tailored nudges (${res.body.engine})`);
  }

  // 4. Agent 2B: Owner Reply Parser (Escalation to CEO Bucket)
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
      `✓ [PASS] /api/agent/chaser (reply parser) -> routed LOG-02 to ${res.body.proposedBucket} / ${res.body.proposedStatus} (${res.body.engine})`
    );
  }

  // 5. Agent 3: Cross-Vertical Dependency & Risk Radar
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
    console.log(`✓ [PASS] /api/agent/risk-radar -> ${res.body.risks.length} risks, health="${res.body.overallHealth}" (${res.body.engine})`);
  }

  // 6. Agent 4: Weekly Review Brief (Structured Executive JSON for UI & PDF)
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
    assert.ok(Array.isArray(res.body.brief.agenda) && res.body.brief.agenda.length >= 3, 'Expected review agenda');
    console.log(
      `✓ [PASS] /api/agent/preread -> structured brief (${res.body.brief.ceoDecisions.length} CEO decisions, ${res.body.brief.escalations.length} escalations, ${res.body.engine})`
    );
  }

  console.log('\nALL 6 AGENT & API CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
