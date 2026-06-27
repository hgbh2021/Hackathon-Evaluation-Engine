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
