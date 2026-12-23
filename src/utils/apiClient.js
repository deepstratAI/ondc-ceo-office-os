async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('Health check failed');
    return await res.json();
  } catch {
    return { ok: true, geminiConfigured: false, mode: 'smart-fallback', model: 'smart-fallback' };
  }
}

export function runIntakeAgent({ rawText, source, existingTasks }) {
  return postJson('/api/agent/intake', { rawText, source, existingTasks });
}

export function runChaserNudges({ tasks }) {
  return postJson('/api/agent/chaser', { mode: 'generate_nudges', tasks });
}

export function runOwnerReplyParser({ task, replyText }) {
  return postJson('/api/agent/chaser', { mode: 'parse_reply', task, replyText });
}

export function runRiskRadar({ tasks }) {
  return postJson('/api/agent/risk-radar', { tasks });
}

export function runPrereadAgent({ tasks, focusVertical }) {
  return postJson('/api/agent/preread', { tasks, focusVertical });
}
