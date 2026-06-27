const API_BASE = '/api';

/**
 * Check server health status.
 */
export async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Server not reachable');
  return res.json();
}

/**
 * Evaluate a hackathon submission.
 */
export async function evaluateSubmission({ problemStatement, submissionText, submissionId, criteria }) {
  const res = await fetch(`${API_BASE}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problemStatement, submissionText, submissionId, criteria }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

/**
 * Analyze a startup pitch.
 */
export async function analyzePitch({ pitchText, pitchId }) {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pitchText, pitchId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

/**
 * Get evaluation history.
 */
export async function getHistory() {
  const res = await fetch(`${API_BASE}/history`);
  if (!res.ok) throw new Error('Failed to fetch history');
  return res.json();
}

/**
 * Fetch specific startup result by file name.
 */
export async function getStartupResult(file) {
  const res = await fetch(`${API_BASE}/history/startup/${encodeURIComponent(file)}`);
  if (!res.ok) throw new Error('Failed to fetch startup result');
  return res.json();
}

/**
 * Delete specific startup result by file name.
 */
export async function deleteStartupResult(file) {
  const res = await fetch(`${API_BASE}/history/startup/${encodeURIComponent(file)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete startup result');
  return res.json();
}

/**
 * Fetch hackathon results for a problem slug.
 */
export async function getHackathonResults(slug) {
  const res = await fetch(`${API_BASE}/history/hackathon/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error('Failed to fetch hackathon results');
  return res.json();
}

/**
 * Delete hackathon evaluation session or specific submission.
 */
export async function deleteHackathonResult(slug, submissionId = null) {
  const url = submissionId 
    ? `${API_BASE}/history/hackathon/${encodeURIComponent(slug)}/${encodeURIComponent(submissionId)}`
    : `${API_BASE}/history/hackathon/${encodeURIComponent(slug)}`;
  const res = await fetch(url, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete hackathon result');
  return res.json();
}
