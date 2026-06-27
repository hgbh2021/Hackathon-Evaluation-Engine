import { useState } from 'react';
import { evaluateSubmission } from '../api';
import { formatTime } from '../utils';
import ScoreBadge from '../components/ScoreBadge';
import LoadingOverlay from '../components/LoadingOverlay';

export default function HackathonEvaluate({ problemStatement, criteria, results, onResultAdded, onViewLeaderboard, onBack }) {
  const [submissionText, setSubmissionText] = useState('');
  const [submissionId, setSubmissionId] = useState(`sub_${String(results.length + 1).padStart(3, '0')}`);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [showDeepAnalysis, setShowDeepAnalysis] = useState(false);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!submissionText.trim()) return;

    setLoading(true);
    setError(null);
    setLastResult(null);

    try {
      const result = await evaluateSubmission({
        problemStatement,
        submissionText: submissionText.trim(),
        submissionId: submissionId.trim() || `sub_${Date.now()}`,
        criteria,
      });

      setLastResult(result);
      onResultAdded(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluateAnother = () => {
    setSubmissionText('');
    setLastResult(null);
    setShowDeepAnalysis(false);
    setSubmissionId(`sub_${String(results.length + 1).padStart(3, '0')}`);
  };

  const loadingSteps = [
    { label: 'Extracting claims', status: 'active' },
    { label: 'Verifying claim consistency', status: 'active' },
    ...criteria.map((c) => ({
      label: `Scoring: ${c.name}`,
      status: 'active',
    })),
    { label: 'Adversarial review', status: 'active' },
    { label: 'Reconciling scores', status: 'active' },
  ];

  return (
    <div className="w-full">
      {/* Page Header */}
      <div style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="flex items-center gap-sm" style={{ marginBottom: 'var(--space-sm)' }}>
          <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ paddingLeft: 0 }}>← Back to Setup</button>
          <span className="text-xs text-muted" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Step 2 of 2 • Deep Analysis</span>
        </div>
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <h1 className="gradient-text" style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>
              Evaluate Submissions
            </h1>
            <p className="text-sm text-muted" style={{ marginTop: '2px' }}>
              {results.length} processed • {criteria.length} active criteria • Multi-pass deep analysis
            </p>
          </div>
          {results.length > 0 && (
            <button
              className="btn btn-secondary"
              onClick={onViewLeaderboard}
              id="view-leaderboard"
            >
              View Leaderboard ({results.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingOverlay
          message="Running deep evaluation pipeline..."
          steps={loadingSteps}
        />
      ) : lastResult ? (
        /* Result Dashboard */
        <div style={{ animation: 'fadeInUp var(--duration-slow) var(--ease-out)' }}>
          <div className="split-layout">
            {/* Left Column: Overall Verdict Card */}
            <div>
              <div className="card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', position: 'sticky', top: '90px' }}>
                <div className="flex justify-between items-start" style={{ marginBottom: 'var(--space-lg)', borderBottom: '1px solid var(--border-secondary)', paddingBottom: 'var(--space-md)' }}>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0 }}>{lastResult.submissionId}</h3>
                    <p className="text-xs text-muted" style={{ marginTop: '4px' }}>
                      {formatTime(lastResult.evaluationTime)} • {lastResult.tokenUsage} tokens
                    </p>
                  </div>
                  <ScoreBadge score={lastResult.weightedScore} size="lg" />
                </div>

                {/* Overall Verdict */}
                <div style={{
                  padding: 'var(--space-md)',
                  background: 'var(--gradient-card)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-primary)',
                  marginBottom: 'var(--space-md)',
                }}>
                  <div className="flex items-center gap-sm" style={{ marginBottom: 'var(--space-sm)' }}>
                    <span className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      RECONCILED VERDICT:
                    </span>
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {lastResult.verdict}
                    </span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                    {lastResult.overallFeedback}
                  </p>
                </div>

                {/* Claims Credibility Summary */}
                {lastResult.deepAnalysis?.claims?.summary && (
                  <div style={{
                    padding: 'var(--space-md)',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: 'var(--space-md)',
                  }}>
                    <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                      Claim Credibility Analysis
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                      {[
                        { label: 'Credible', value: lastResult.deepAnalysis.claims.summary.credible, color: 'var(--accent-400)' },
                        { label: 'Unsubstantiated', value: lastResult.deepAnalysis.claims.summary.unsubstantiated, color: 'var(--warm-400)' },
                        { label: 'Contradictory', value: lastResult.deepAnalysis.claims.summary.contradictory, color: 'var(--danger-400)' },
                        { label: 'Vague', value: lastResult.deepAnalysis.claims.summary.vague, color: 'var(--text-tertiary)' },
                      ].map(({ label, value, color }) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{label}</span>
                          <span className="font-mono font-bold text-sm" style={{ color }}>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key Gaps */}
                {lastResult.deepAnalysis?.keyGaps?.length > 0 && (
                  <div style={{
                    padding: 'var(--space-md)',
                    background: 'rgba(244, 63, 94, 0.04)',
                    border: '1px solid rgba(244, 63, 94, 0.12)',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: 'var(--space-md)',
                  }}>
                    <div className="text-xs font-bold" style={{ color: 'var(--danger-400)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                      Key Gaps Identified
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '16px' }}>
                      {lastResult.deepAnalysis.keyGaps.map((gap, i) => (
                        <li key={i} className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '4px' }}>{gap}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Adversarial Review Summary */}
                {lastResult.deepAnalysis?.challengeMeta && (
                  <div style={{
                    padding: 'var(--space-md)',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                  }}>
                    <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                      Adversarial Review
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'center' }}>
                      <div>
                        <span className="font-mono font-bold" style={{ fontSize: '1.2rem', color: 'var(--warm-400)' }}>{lastResult.deepAnalysis.challengeMeta.challenged_count}</span>
                        <span className="text-xs text-muted" style={{ marginLeft: '4px' }}>challenged</span>
                      </div>
                      <div>
                        <span className="font-mono font-bold" style={{ fontSize: '1.2rem', color: 'var(--accent-400)' }}>{lastResult.deepAnalysis.challengeMeta.upheld_count}</span>
                        <span className="text-xs text-muted" style={{ marginLeft: '4px' }}>upheld</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Detailed Criteria Score Stack */}
            <div>
              <h3 style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)' }}>
                Criteria Breakdowns
              </h3>
              <div className="flex flex-col gap-sm">
                {lastResult.criteriaScores.map((cs, i) => (
                  <div key={i} className="card" style={{
                    padding: 'var(--space-md)',
                    background: 'var(--bg-card)',
                    borderColor: cs.was_adjusted ? 'var(--warm-400)' : 'var(--border-secondary)',
                    borderWidth: cs.was_adjusted ? '1px' : '1px',
                  }}>
                    <div style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                        <ScoreBadge score={cs.score} size="md" />
                        {cs.was_adjusted && (
                          <span className="text-xs" style={{
                            color: 'var(--warm-400)',
                            textDecoration: 'line-through',
                            fontFamily: 'var(--font-mono)',
                          }}>
                            was {cs.original_score}
                          </span>
                        )}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="flex justify-between items-center" style={{ marginBottom: '6px' }}>
                          <div className="flex items-center gap-sm">
                            <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{cs.criterion}</span>
                            {cs.was_adjusted && (
                              <span style={{
                                fontSize: '0.625rem',
                                padding: '2px 6px',
                                borderRadius: 'var(--radius-full)',
                                background: 'rgba(245, 158, 11, 0.1)',
                                color: 'var(--warm-400)',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                              }}>
                                Adjusted
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted font-mono" style={{ padding: '2px 6px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                            ×{cs.weight}
                          </span>
                        </div>
                        <p className="text-sm" style={{ color: 'var(--text-tertiary)', lineHeight: 1.5, margin: 0 }}>
                          {cs.justification}
                        </p>

                        {/* Adjustment Reason */}
                        {cs.was_adjusted && cs.adjustment_reason && (
                          <div style={{
                            marginTop: 'var(--space-sm)',
                            padding: '8px 12px',
                            background: 'rgba(245, 158, 11, 0.06)',
                            borderLeft: '3px solid var(--warm-400)',
                            borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                            fontSize: '0.8125rem',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.5,
                          }}>
                            <span className="text-xs font-bold" style={{ color: 'var(--warm-400)' }}>ADJUSTMENT: </span>
                            {cs.adjustment_reason}
                          </div>
                        )}

                        {/* Evidence Section */}
                        {cs.supporting_evidence?.length > 0 && (
                          <div style={{ marginTop: 'var(--space-sm)' }}>
                            <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Evidence Cited
                            </div>
                            {cs.supporting_evidence.map((ev, j) => (
                              <div key={j} style={{
                                display: 'flex',
                                gap: '8px',
                                alignItems: 'flex-start',
                                marginBottom: '4px',
                              }}>
                                <span style={{
                                  fontSize: '0.625rem',
                                  padding: '2px 6px',
                                  borderRadius: 'var(--radius-full)',
                                  background: ev.strength === 'strong' ? 'rgba(16, 185, 129, 0.1)' :
                                    ev.strength === 'moderate' ? 'rgba(99, 102, 241, 0.1)' :
                                    ev.strength === 'weak' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(244, 63, 94, 0.1)',
                                  color: ev.strength === 'strong' ? 'var(--accent-400)' :
                                    ev.strength === 'moderate' ? 'var(--primary-400)' :
                                    ev.strength === 'weak' ? 'var(--warm-400)' : 'var(--danger-400)',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  flexShrink: 0,
                                  marginTop: '2px',
                                }}>
                                  {ev.strength}
                                </span>
                                <span className="text-xs" style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', lineHeight: 1.4 }}>
                                  "{ev.quote}"
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Missing Evidence */}
                        {cs.missing_evidence?.length > 0 && (
                          <div style={{ marginTop: 'var(--space-sm)' }}>
                            <div className="text-xs font-bold" style={{ color: 'var(--danger-400)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Missing Evidence
                            </div>
                            {cs.missing_evidence.map((m, j) => (
                              <div key={j} className="text-xs" style={{ color: 'var(--text-tertiary)', marginBottom: '2px', paddingLeft: '8px', borderLeft: '2px solid rgba(244, 63, 94, 0.2)' }}>
                                {m}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Collapsible Deep Analysis Section */}
              {lastResult.deepAnalysis && (
                <div style={{ marginTop: 'var(--space-lg)' }}>
                  <button
                    className="btn btn-ghost w-full"
                    onClick={() => setShowDeepAnalysis(!showDeepAnalysis)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 'var(--space-md)',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-secondary)',
                    }}
                  >
                    <span className="text-sm font-bold" style={{ color: 'var(--text-accent)' }}>
                      🔍 Deep Analysis Artifacts
                    </span>
                    <span className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
                      {showDeepAnalysis ? '▲ Hide' : '▼ Show'}
                    </span>
                  </button>

                  {showDeepAnalysis && (
                    <div style={{ marginTop: 'var(--space-md)', animation: 'fadeIn var(--duration-normal)' }}>
                      {/* Extracted Claims */}
                      <div className="card" style={{ padding: 'var(--space-md)', background: 'var(--bg-card)', marginBottom: 'var(--space-md)' }}>
                        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)', marginBottom: 'var(--space-sm)' }}>
                          Extracted Claims ({lastResult.deepAnalysis.claims.totalClaims})
                        </h4>
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                          {lastResult.deepAnalysis.claims.extracted.map((claim, i) => {
                            const verification = lastResult.deepAnalysis.claims.verified.find(v => v.id === claim.id);
                            const statusColors = {
                              credible: { bg: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-400)' },
                              unsubstantiated: { bg: 'rgba(245, 158, 11, 0.1)', color: 'var(--warm-400)' },
                              contradictory: { bg: 'rgba(244, 63, 94, 0.1)', color: 'var(--danger-400)' },
                              vague: { bg: 'rgba(148, 163, 184, 0.1)', color: 'var(--text-tertiary)' },
                            };
                            const status = verification?.status || 'unknown';
                            const colors = statusColors[status] || statusColors.vague;

                            return (
                              <div key={i} style={{
                                display: 'flex',
                                gap: '8px',
                                alignItems: 'flex-start',
                                padding: '8px 0',
                                borderBottom: '1px solid var(--border-secondary)',
                              }}>
                                <span className="font-mono text-xs" style={{ color: 'var(--text-tertiary)', flexShrink: 0, width: '24px' }}>{claim.id}</span>
                                <span style={{
                                  fontSize: '0.625rem',
                                  padding: '2px 6px',
                                  borderRadius: 'var(--radius-full)',
                                  background: colors.bg,
                                  color: colors.color,
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  flexShrink: 0,
                                  marginTop: '1px',
                                }}>
                                  {status}
                                </span>
                                <div style={{ flex: 1 }}>
                                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{claim.text}</span>
                                  {verification?.reason && (
                                    <p className="text-xs" style={{ color: 'var(--text-tertiary)', margin: '2px 0 0', fontStyle: 'italic' }}>
                                      {verification.reason}
                                    </p>
                                  )}
                                </div>
                                <span style={{
                                  fontSize: '0.625rem',
                                  padding: '2px 6px',
                                  borderRadius: 'var(--radius-full)',
                                  background: 'var(--bg-secondary)',
                                  color: 'var(--text-tertiary)',
                                  flexShrink: 0,
                                }}>
                                  {claim.type}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Adversarial Challenges Detail */}
                      {lastResult.deepAnalysis.challenges?.length > 0 && (
                        <div className="card" style={{ padding: 'var(--space-md)', background: 'var(--bg-card)' }}>
                          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)', marginBottom: 'var(--space-sm)' }}>
                            ⚔️ Adversarial Challenges
                          </h4>
                          {lastResult.deepAnalysis.challenges.map((ch, i) => (
                            <div key={i} style={{
                              padding: '8px 12px',
                              marginBottom: '8px',
                              background: ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.04)' : 'rgba(245, 158, 11, 0.04)',
                              border: `1px solid ${ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)'}`,
                              borderRadius: 'var(--radius-md)',
                            }}>
                              <div className="flex justify-between items-center" style={{ marginBottom: '4px' }}>
                                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{ch.criterion}</span>
                                <div className="flex gap-xs">
                                  <span className="font-mono text-xs" style={{ color: 'var(--text-tertiary)' }}>was {ch.original_score}</span>
                                  <span style={{
                                    fontSize: '0.625rem',
                                    padding: '2px 6px',
                                    borderRadius: 'var(--radius-full)',
                                    background: ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.1)' :
                                      ch.suggested_direction === 'lower' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                    color: ch.suggested_direction === 'uphold' ? 'var(--accent-400)' :
                                      ch.suggested_direction === 'lower' ? 'var(--danger-400)' : 'var(--primary-400)',
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                  }}>
                                    {ch.suggested_direction}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs" style={{ color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.5 }}>{ch.challenge}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action buttons footer */}
          <div className="flex gap-md justify-between" style={{ borderTop: '1px solid var(--border-secondary)', marginTop: 'var(--space-2xl)', paddingTop: 'var(--space-lg)' }}>
            <button className="btn btn-primary btn-lg" onClick={handleEvaluateAnother}>
              + Evaluate Next Submission
            </button>
            {results.length > 0 && (
              <button className="btn btn-secondary btn-lg" onClick={onViewLeaderboard}>
                View Leaderboard ({results.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Submission Entry */
        <div style={{ animation: 'fadeIn var(--duration-normal)' }}>
          <div className="split-layout">
            {/* Left Column: Problem statement card preview */}
            <div>
              <div className="card" style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-secondary)',
                borderLeft: '4px solid var(--text-accent)',
                padding: 'var(--space-md)',
                position: 'sticky',
                top: '90px'
              }}>
                <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', marginBottom: 'var(--space-xs)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  ACTIVE PROBLEM CONTEXT
                </div>
                <p className="text-sm" style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6, margin: 0, maxHeight: '350px', overflowY: 'auto' }}>
                  {problemStatement}
                </p>
              </div>
            </div>

            {/* Right Column: Input entry card */}
            <div className="card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', padding: 'var(--space-xl)' }}>
              <form onSubmit={handleEvaluate}>
                <div className="form-group" style={{ marginBottom: 'var(--space-md)' }}>
                  <label className="form-label" htmlFor="submission-id">Submission ID</label>
                  <input
                    id="submission-id"
                    type="text"
                    className="form-input"
                    value={submissionId}
                    onChange={(e) => setSubmissionId(e.target.value)}
                    placeholder="sub_001"
                    style={{ maxWidth: '160px' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                  <label className="form-label" htmlFor="submission-text">
                    Submitted Pitch / Idea Text
                    <span className="label-hint">— copy the text content</span>
                  </label>
                  <textarea
                    id="submission-text"
                    className="form-textarea"
                    style={{ minHeight: '220px', fontSize: '0.875rem' }}
                    placeholder="Paste the hackathon team's text submission here. Focus on details regarding implementation details, solution structure, constraints, and architecture designs..."
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    rows={10}
                  />
                </div>

                {error && (
                  <div style={{
                    padding: 'var(--space-md)',
                    background: 'rgba(244, 63, 94, 0.08)',
                    border: '1px solid rgba(244, 63, 94, 0.15)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--danger-400)',
                    fontSize: '0.875rem',
                    marginBottom: 'var(--space-md)',
                  }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-lg w-full"
                  disabled={!submissionText.trim()}
                  id="evaluate-btn"
                  style={{ cursor: submissionText.trim() ? 'pointer' : 'not-allowed' }}
                >
                  Run Deep Evaluation
                </button>

                {/* Pipeline info */}
                <div className="flex justify-center gap-sm" style={{ marginTop: 'var(--space-md)', flexWrap: 'wrap' }}>
                  {['Claim Extraction', 'Verification', 'Scoring', 'Adversarial Review', 'Reconciliation'].map(step => (
                    <span key={step} className="text-xs text-muted" style={{
                      padding: '4px 10px',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid var(--border-secondary)',
                    }}>
                      {step}
                    </span>
                  ))}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
