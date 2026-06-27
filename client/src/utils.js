/**
 * Get the CSS class for a score value (1-10).
 */
export function getScoreClass(score) {
  if (score >= 8) return 'score-excellent';
  if (score >= 6) return 'score-good';
  if (score >= 4) return 'score-average';
  return 'score-poor';
}

/**
 * Get investibility display text.
 */
export function getInvestibilityLabel(value) {
  const labels = {
    strong_yes: 'Strong Yes',
    lean_yes: 'Lean Yes',
    neutral: 'Neutral',
    lean_no: 'Lean No',
    strong_no: 'Strong No',
  };
  return labels[value] || value;
}

/**
 * Format evaluation time in human-readable form.
 */
export function formatTime(ms) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Format a date string.
 */
export function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Default hackathon criteria matching the design doc.
 */
export const DEFAULT_CRITERIA = [
  {
    name: 'Problem Understanding',
    description: 'Does this submission demonstrate a clear understanding of the problem? Does it correctly identify the core challenge, address the right audience, and acknowledge stated constraints? Or does it solve a different problem?',
    weight: 2.0,
  },
  {
    name: 'Solution Quality',
    description: 'Is the proposed solution logically sound and well-structured? Does the approach follow from the problem? Is the architecture coherent? Do the technical choices fit the problem? Does it solve rather than just describe?',
    weight: 2.0,
  },
  {
    name: 'Innovation & Creativity',
    description: 'Does this offer a novel or creative approach? Is there a unique angle or unexpected combination of ideas? Note: novelty must also be sensible — creative but impractical scores low.',
    weight: 1.5,
  },
  {
    name: 'Feasibility & Practicality',
    description: 'Could this realistically be built and deployed? Are technical assumptions realistic? Does it rely on accessible technology? Are scale and cost estimates reasonable? Flag hand-waving.',
    weight: 1.5,
  },
  {
    name: 'Completeness & Depth',
    description: 'Has the team thought through this thoroughly? Are edge cases considered? Failure modes? User experience? Scalability? Or is it surface-level?',
    weight: 1.0,
  },
];
