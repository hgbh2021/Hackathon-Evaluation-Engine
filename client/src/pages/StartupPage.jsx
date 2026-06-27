import { useState, useEffect } from 'react';
import { analyzePitch, getHistory, getStartupResult, deleteStartupResult } from '../api';
import { getInvestibilityLabel, formatTime } from '../utils';
import ScoreBadge from '../components/ScoreBadge';
import LoadingOverlay from '../components/LoadingOverlay';

export default function StartupPage() {
  const [pitchText, setPitchText] = useState('');
  const [pitchId, setPitchId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('');
  const [showDeepAnalysis, setShowDeepAnalysis] = useState(false);
  const [savedHistory, setSavedHistory] = useState([]);

  const loadHistoryList = async () => {
    try {
      const data = await getHistory();
      if (data && data.startup) {
        setSavedHistory(data.startup);
      }
    } catch {
      // Ignore background history fetch error
    }
  };

  useEffect(() => {
    loadHistoryList();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!pitchText.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await analyzePitch({
        pitchText: pitchText.trim(),
        pitchId: pitchId.trim() || undefined,
      });
      setResult(res);
      if (res.frameworks && res.frameworks.length > 0) {
        setActiveTab(res.frameworks[0].framework);
      }
      loadHistoryList();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSavedResult = async (file) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getStartupResult(file);
      setResult(res);
      if (res.frameworks && res.frameworks.length > 0) {
        setActiveTab(res.frameworks[0].framework);
      }
    } catch (err) {
      setError(err.message || 'Failed to load saved evaluation');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSavedResult = async (file, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this evaluation history record?')) return;
    try {
      await deleteStartupResult(file);
      setSavedHistory(prev => prev.filter(item => item.file !== file));
      if (result && result.pitchId && file.includes(result.pitchId.toLowerCase().replace(/[^a-z0-9]/g, ''))) {
        setResult(null);
      }
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
  };

  const handleReset = () => {
    setPitchText('');
    setPitchId('');
    setResult(null);
    setError(null);
    setActiveTab('');
    loadHistoryList();
  };

  const frameworkIcons = {
    'RICE': 'R',
    'Market Viability': '📈',
    'Competitive Moat': '🏰',
    'Business Model Coherence': '💰',
    'Risk Assessment': '!',
  };

  const loadingSteps = [
    { label: 'Extracting claims', status: 'active' },
    { label: 'Verifying claim consistency', status: 'active' },
    { label: 'RICE Score Analysis', status: 'active' },
    { label: 'Market Viability (TAM/SAM/SOM)', status: 'active' },
    { label: 'Competitive Moat Assessment', status: 'active' },
    { label: 'Business Model Coherence', status: 'active' },
    { label: 'Risk Assessment', status: 'active' },
    { label: 'Adversarial review', status: 'active' },
    { label: 'Reconciling verdict', status: 'active' },
  ];

  if (loading) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: '700px', margin: '0 auto' }}>
          <LoadingOverlay
            message="Analyzing pitch through 5 frameworks..."
            steps={loadingSteps}
          />
        </div>
      </div>
    );
  }

  if (result) {
    const currentFw = result.frameworks.find(fw => fw.framework === activeTab);

    return (
      <div className="page">
        <div className="container">
          {/* Header */}
          <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-xl)' }}>
            <div>
              <h1 className="gradient-text" style={{ fontSize: '2rem', marginBottom: 'var(--space-xs)' }}>
                Pitch Analysis Report
              </h1>
              <p className="text-sm text-muted">
                {result.pitchId} • {formatTime(result.evaluationTime)} • {result.tokenUsage} tokens
              </p>
            </div>
            <button className="btn btn-secondary" onClick={handleReset}>
              ← Analyze New Pitch
            </button>
          </div>

          {/* Verdict Section */}
          <div className="verdict-section" style={{ marginBottom: 'var(--space-xl)', background: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}>
            <div className="verdict-header">
              <ScoreBadge score={result.verdict.overall_confidence} size="lg" />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap', marginBottom: 'var(--space-xs)' }}>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-primary)' }}>{result.verdict.one_liner}</h2>
                </div>
                <span className={`invest-badge invest-${result.verdict.investibility}`}>
                  {getInvestibilityLabel(result.verdict.investibility)}
                </span>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem', marginBottom: 'var(--space-lg)' }}>
              {result.verdict.executive_summary}
            </p>

            <div className="verdict-conditions">
              <div className="verdict-condition verdict-proceed" style={{ background: 'rgba(16, 185, 129, 0.04)', borderColor: 'rgba(16, 185, 129, 0.15)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)' }}>
                <div className="verdict-condition-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--accent-400)', fontWeight: 700, marginBottom: '6px' }}>
                  PROCEED IF
                </div>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5 }}>{result.verdict.proceed_if}</p>
              </div>
              <div className="verdict-condition verdict-walkaway" style={{ background: 'rgba(244, 63, 94, 0.04)', borderColor: 'rgba(244, 63, 94, 0.15)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)' }}>
                <div className="verdict-condition-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--danger-400)', fontWeight: 700, marginBottom: '6px' }}>
                  WALK AWAY IF
                </div>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5 }}>{result.verdict.walk_away_if}</p>
              </div>
            </div>

            {/* Claims Credibility Summary */}
            {result.deepAnalysis?.claims?.summary && (
              <div style={{
                padding: 'var(--space-md)',
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-md)',
                marginBottom: 'var(--space-md)',
              }}>
                <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                  Claim Credibility Analysis ({result.deepAnalysis.claims.totalClaims} claims)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  {[
                    { label: 'Credible', value: result.deepAnalysis.claims.summary.credible, color: 'var(--accent-400)' },
                    { label: 'Unsubstantiated', value: result.deepAnalysis.claims.summary.unsubstantiated, color: 'var(--warm-400)' },
                    { label: 'Contradictory', value: result.deepAnalysis.claims.summary.contradictory, color: 'var(--danger-400)' },
                    { label: 'Vague', value: result.deepAnalysis.claims.summary.vague, color: 'var(--text-tertiary)' },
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
            {result.deepAnalysis?.keyGaps?.length > 0 && (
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
                  {result.deepAnalysis.keyGaps.map((gap, i) => (
                    <li key={i} className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '4px' }}>{gap}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Adversarial Review Summary */}
            {result.deepAnalysis?.challengeMeta && (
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
                    <span className="font-mono font-bold" style={{ fontSize: '1.2rem', color: 'var(--warm-400)' }}>{result.deepAnalysis.challengeMeta.challenged_count}</span>
                    <span className="text-xs text-muted" style={{ marginLeft: '4px' }}>challenged</span>
                  </div>
                  <div>
                    <span className="font-mono font-bold" style={{ fontSize: '1.2rem', color: 'var(--accent-400)' }}>{result.deepAnalysis.challengeMeta.upheld_count}</span>
                    <span className="text-xs text-muted" style={{ marginLeft: '4px' }}>upheld</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Framework tabs selector */}
          <div style={{ marginBottom: 'var(--space-md)' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)' }}>
              Detailed Framework Reports
            </h3>
            <div className="tabs-container">
              {result.frameworks.map((fw) => (
                <button
                  key={fw.framework}
                  className={`tab-btn ${activeTab === fw.framework ? 'active' : ''}`}
                  onClick={() => setActiveTab(fw.framework)}
                >
                  <span style={{ marginRight: '6px' }}>{frameworkIcons[fw.framework] || '📋'}</span>
                  {fw.framework}
                  {fw.was_adjusted && (
                    <span style={{
                      marginLeft: '6px',
                      fontSize: '0.5625rem',
                      padding: '1px 5px',
                      borderRadius: 'var(--radius-full)',
                      background: 'rgba(245, 158, 11, 0.1)',
                      color: 'var(--warm-400)',
                      fontWeight: 700,
                    }}>
                      ADJ
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Active Framework Content */}
          {currentFw && (
            <div className="framework-card" style={{ display: 'block', padding: 'var(--space-xl)', background: 'var(--bg-card)' }}>
              <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border-secondary)', paddingBottom: 'var(--space-md)', marginBottom: 'var(--space-lg)' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {currentFw.framework} Analysis
                  </h3>
                  <p className="text-sm text-accent" style={{ fontStyle: 'italic', margin: 0 }}>
                    {currentFw.justification}
                  </p>
                </div>
                <div className="flex items-center gap-md">
                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>Confidence:</span>
                  <ScoreBadge score={currentFw.adjusted_confidence || currentFw.confidence_score} />
                  {currentFw.was_adjusted && (
                    <span className="text-xs" style={{ color: 'var(--warm-400)', textDecoration: 'line-through', fontFamily: 'var(--font-mono)' }}>
                      was {currentFw.original_confidence}
                    </span>
                  )}
                </div>
              </div>

              {/* Adjustment reason */}
              {currentFw.was_adjusted && currentFw.adjustment_reason && (
                <div style={{
                  padding: '8px 12px',
                  marginBottom: 'var(--space-md)',
                  background: 'rgba(245, 158, 11, 0.06)',
                  borderLeft: '3px solid var(--warm-400)',
                  borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                  fontSize: '0.8125rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}>
                  <span className="text-xs font-bold" style={{ color: 'var(--warm-400)' }}>ADVERSARIAL ADJUSTMENT: </span>
                  {currentFw.adjustment_reason}
                </div>
              )}

              <div className="framework-card-body" style={{ padding: 0 }}>
                {renderFrameworkDetails(currentFw)}
              </div>

              {/* Evidence Cited */}
              {currentFw.evidence_cited?.length > 0 && (
                <div style={{ marginTop: 'var(--space-md)', padding: 'var(--space-md)', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                  <div className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-sm)' }}>
                    Evidence Cited
                  </div>
                  {currentFw.evidence_cited.map((ev, j) => (
                    <div key={j} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--primary-400)', flexShrink: 0, marginTop: '1px' }}>•</span>
                      <div>
                        <span className="text-xs" style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>"{ev.quote}"</span>
                        {ev.relevance && (
                          <span className="text-xs" style={{ color: 'var(--text-muted)', marginLeft: '4px' }}>— {ev.relevance}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Collapsible Deep Analysis Artifacts */}
          {result.deepAnalysis && (
            <div style={{ marginTop: 'var(--space-xl)' }}>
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
                      Extracted Claims ({result.deepAnalysis.claims.totalClaims})
                    </h4>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {result.deepAnalysis.claims.extracted.map((claim, i) => {
                        const verification = result.deepAnalysis.claims.verified.find(v => v.id === claim.id);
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
                            display: 'flex', gap: '8px', alignItems: 'flex-start',
                            padding: '8px 0', borderBottom: '1px solid var(--border-secondary)',
                          }}>
                            <span className="font-mono text-xs" style={{ color: 'var(--text-tertiary)', flexShrink: 0, width: '24px' }}>{claim.id}</span>
                            <span style={{
                              fontSize: '0.625rem', padding: '2px 6px', borderRadius: 'var(--radius-full)',
                              background: colors.bg, color: colors.color,
                              fontWeight: 700, textTransform: 'uppercase', flexShrink: 0, marginTop: '1px',
                            }}>{status}</span>
                            <div style={{ flex: 1 }}>
                              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{claim.text}</span>
                              {verification?.reason && (
                                <p className="text-xs" style={{ color: 'var(--text-tertiary)', margin: '2px 0 0', fontStyle: 'italic' }}>
                                  {verification.reason}
                                </p>
                              )}
                            </div>
                            <span style={{
                              fontSize: '0.625rem', padding: '2px 6px', borderRadius: 'var(--radius-full)',
                              background: 'var(--bg-secondary)', color: 'var(--text-tertiary)', flexShrink: 0,
                            }}>{claim.type}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Adversarial Challenges Detail */}
                  {result.deepAnalysis.challenges?.length > 0 && (
                    <div className="card" style={{ padding: 'var(--space-md)', background: 'var(--bg-card)' }}>
                      <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)', marginBottom: 'var(--space-sm)' }}>
                        ⚔️ Adversarial Challenges
                      </h4>
                      {result.deepAnalysis.challenges.map((ch, i) => (
                        <div key={i} style={{
                          padding: '8px 12px', marginBottom: '8px',
                          background: ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.04)' : 'rgba(245, 158, 11, 0.04)',
                          border: `1px solid ${ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)'}`,
                          borderRadius: 'var(--radius-md)',
                        }}>
                          <div className="flex justify-between items-center" style={{ marginBottom: '4px' }}>
                            <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{ch.framework}</span>
                            <div className="flex gap-xs">
                              <span className="font-mono text-xs" style={{ color: 'var(--text-tertiary)' }}>was {ch.original_confidence}</span>
                              <span style={{
                                fontSize: '0.625rem', padding: '2px 6px', borderRadius: 'var(--radius-full)',
                                background: ch.suggested_direction === 'uphold' ? 'rgba(16, 185, 129, 0.1)' :
                                  ch.suggested_direction === 'lower' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                color: ch.suggested_direction === 'uphold' ? 'var(--accent-400)' :
                                  ch.suggested_direction === 'lower' ? 'var(--danger-400)' : 'var(--primary-400)',
                                fontWeight: 700, textTransform: 'uppercase',
                              }}>{ch.suggested_direction}</span>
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
    );
  }

  // Split-layout Input form
  return (
    <div className="page">
      <div className="container">
        <div className="split-layout">
          {/* Left panel: Info/guidance */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-sm)',
              padding: '6px 12px',
              background: 'var(--bg-info-subtle)',
              border: '1px solid var(--border-info-subtle)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.75rem',
              color: 'var(--text-accent)',
              fontWeight: 600,
              width: 'fit-content',
              marginBottom: 'var(--space-md)'
            }}>
              Analytical suite
            </div>
            
            <h1 className="gradient-text" style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: 'var(--space-md)' }}>
              Startup Pitch Analysis
            </h1>
            
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 'var(--space-xl)', fontSize: '0.95rem' }}>
              Evaluate your business concept across 5 distinct institutional review models. The evaluator decomposes statements to grade market depth, strategic defense layers, and prioritize product metrics.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              {[
                { label: 'RICE Score Metric', desc: 'Grades customer Reach, user Impact, score Confidence, and relative design Effort.' },
                { label: 'TAM / SAM / SOM', desc: 'Estimates market volumes and validates plausibility bounds on sizing claims.' },
                { label: 'Competitive Defensibility', desc: 'Applies Porter\'s Forces to map threats, substitution risks, and buyer powers.' },
                { label: 'Business Model Integrity', desc: 'Verifies revenue clarity, segment alignments, cost assumptions, and unit economics.' }
              ].map((fw, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'flex-start' }}>
                  <span style={{ color: 'var(--primary-400)', fontWeight: 'bold', fontSize: '1rem', marginTop: '1px' }}>✓</span>
                  <div>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{fw.label}</h4>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.4 }}>{fw.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {savedHistory.length > 0 && (
              <div style={{ marginTop: 'var(--space-xl)', padding: 'var(--space-md)', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-secondary)' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📜 Saved Evaluations ({savedHistory.length})</span>
                  <span className="text-xs text-muted font-mono" style={{ textTransform: 'none', fontWeight: 400 }}>Instant UI test</span>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', maxHeight: '320px', overflowY: 'auto' }}>
                  {savedHistory.map((item) => (
                    <div
                      key={item.file}
                      onClick={() => handleLoadSavedResult(item.file)}
                      style={{
                        padding: 'var(--space-sm) var(--space-md)',
                        background: 'var(--bg-secondary)',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0, paddingRight: '8px' }}>
                        <div className="flex items-center gap-sm" style={{ flexWrap: 'wrap' }}>
                          <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{item.pitchId}</span>
                          <span className="text-xs text-muted font-mono">{item.date}</span>
                        </div>
                        {item.oneLiner && (
                          <p className="text-xs text-muted truncate" style={{ margin: '2px 0 0 0' }}>{item.oneLiner}</p>
                        )}
                      </div>
                      <button
                        onClick={(e) => handleDeleteSavedResult(item.file, e)}
                        className="btn btn-ghost btn-sm"
                        title="Delete evaluation record"
                        style={{ color: 'var(--danger-400)', padding: '4px 8px', flexShrink: 0 }}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Glass form card */}
          <div className="card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', padding: 'var(--space-xl)' }}>
            <form onSubmit={handleAnalyze}>
              <div className="form-group" style={{ marginBottom: 'var(--space-md)' }}>
                <label className="form-label" htmlFor="pitch-id">
                  Pitch Identifier
                  <span className="label-hint">— internal label</span>
                </label>
                <input
                  id="pitch-id"
                  type="text"
                  className="form-input"
                  placeholder="SmartInventory v1.0"
                  value={pitchId}
                  onChange={(e) => setPitchId(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                <label className="form-label" htmlFor="pitch-text">
                  Startup Idea / Value Pitch Text
                  <span className="label-hint">— provide high context</span>
                </label>
                <textarea
                  id="pitch-text"
                  className="form-textarea"
                  style={{ minHeight: '260px', fontSize: '0.875rem' }}
                  placeholder="Paste your idea pitch or executive summary here. Specify target audience, revenue model, known traction, estimated pricing plans, unit economics, or user acquisition plans..."
                  value={pitchText}
                  onChange={(e) => setPitchText(e.target.value)}
                  rows={12}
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
                disabled={!pitchText.trim()}
                id="analyze-btn"
                style={{ cursor: pitchText.trim() ? 'pointer' : 'not-allowed' }}
              >
                Run Deep Framework Analysis
              </button>

              <div className="flex justify-center gap-sm" style={{ marginTop: 'var(--space-lg)', flexWrap: 'wrap' }}>
                {['RICE', 'TAM/SAM/SOM', 'Porter\'s', 'Business Canvas', 'Risk Matrix'].map(fw => (
                  <span key={fw} className="text-xs text-muted" style={{
                    padding: '4px 10px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--border-secondary)',
                  }}>
                    {fw}
                  </span>
                ))}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Render framework-specific component details.
 */
function renderFrameworkDetails(fw) {
  const { framework, components, risks } = fw;

  if (framework === 'RICE' && components) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-md)' }}>
        {['reach', 'impact', 'confidence', 'effort'].map(key => {
          const comp = components[key];
          if (!comp) return null;
          return (
            <div key={key} className="framework-component" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', margin: 0 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-sm)' }}>
                <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.06em' }}>
                  {key.toUpperCase()}
                </span>
                <ScoreBadge score={comp.score} size="sm" />
              </div>
              <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.5, margin: 0 }}>{comp.reasoning}</p>
            </div>
          );
        })}
        {fw.rice_score != null && (
          <div style={{
            gridColumn: '1 / -1',
            padding: 'var(--space-md)',
            background: 'var(--gradient-card)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-md)',
            textAlign: 'center',
          }}>
            <span className="text-xs text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Computed Composite RICE Priority Score: </span>
            <span className="font-mono font-bold" style={{ fontSize: '1.2rem', color: 'var(--primary-400)' }}>
              {Number(fw.rice_score).toFixed(1)}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (framework === 'Market Viability' && components) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
          {['tam', 'sam', 'som'].map(key => {
            const comp = components[key];
            if (!comp) return null;
            const plausibilityText = String(comp.plausibility || '');
            const isLongPlausibility = plausibilityText.length > 30 || plausibilityText.includes('\n') || plausibilityText.includes('.');
            
            return (
              <div key={key} className="framework-component" style={{
                background: 'var(--bg-secondary)',
                padding: 'var(--space-md)',
                borderRadius: 'var(--radius-md)',
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-sm)' }}>
                    <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.06em' }}>
                      {key.toUpperCase()}
                    </span>
                    <span className={`invest-badge invest-${comp.plausibility === 'high' ? 'lean_yes' : comp.plausibility === 'low' ? 'lean_no' : 'neutral'}`}
                      style={{ fontSize: '0.625rem', padding: '2px 8px', textTransform: 'uppercase' }}>
                      Plausibility: {isLongPlausibility ? (comp.plausibility === 'high' ? 'High' : comp.plausibility === 'low' ? 'Low' : 'Evaluated') : comp.plausibility}
                    </span>
                  </div>
                  <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.6, margin: 0, color: 'var(--text-secondary)' }}>{comp.assessment}</p>
                </div>

                {isLongPlausibility && (
                  <div style={{
                    marginTop: 'var(--space-md)',
                    padding: 'var(--space-sm) var(--space-md)',
                    background: 'rgba(245, 158, 11, 0.08)',
                    borderLeft: '3px solid var(--warm-400)',
                    borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                    fontSize: '0.8125rem',
                    color: 'var(--text-primary)',
                    lineHeight: 1.5
                  }}>
                    <span className="text-xs font-bold" style={{ color: 'var(--warm-400)', display: 'block', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Plausibility Analysis
                    </span>
                    {plausibilityText.replace(/^plausibility:\s*/i, '')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {components.market_trend && (
          <div style={{
            padding: 'var(--space-md)',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid var(--border-secondary)'
          }}>
            <span className="text-xs text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Market Growth Profile: </span>
            <span className="font-semibold" style={{
              textTransform: 'uppercase',
              fontSize: '0.8125rem',
              color: components.market_trend === 'growing' ? 'var(--accent-400)' :
                components.market_trend === 'declining' ? 'var(--danger-400)' : 'var(--text-secondary)'
            }}>
              {components.market_trend}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (framework === 'Competitive Moat' && components) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-md)' }}>
        {[
          { key: 'barriers_to_entry', label: 'Barriers to Entry', badgeKey: 'strength' },
          { key: 'existing_alternatives', label: 'Existing Alternatives', badgeKey: 'threat_level' },
          { key: 'substitute_risk', label: 'Substitute Risk', badgeKey: 'threat_level' },
          { key: 'buyer_power', label: 'Buyer Power', badgeKey: 'level' },
        ].map(({ key, label, badgeKey }) => {
          const comp = components[key];
          if (!comp) return null;
          const badgeVal = comp[badgeKey];
          return (
            <div key={key} className="framework-component" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', margin: 0 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-sm)' }}>
                <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem' }}>{label}</span>
                <span style={{
                  fontSize: '0.625rem',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-full)',
                  background: badgeVal === 'strong' || badgeVal === 'low' ? 'rgba(16, 185, 129, 0.1)' :
                    badgeVal === 'weak' || badgeVal === 'high' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: badgeVal === 'strong' || badgeVal === 'low' ? 'var(--accent-400)' :
                    badgeVal === 'weak' || badgeVal === 'high' ? 'var(--danger-400)' : 'var(--warm-400)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}>
                  {badgeVal}
                </span>
              </div>
              <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.5, margin: 0 }}>{comp.assessment}</p>
            </div>
          );
        })}
      </div>
    );
  }

  if (framework === 'Business Model Coherence' && components) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-md)' }}>
        {[
          { key: 'revenue_model', label: 'Revenue Model', badgeKey: 'clarity' },
          { key: 'customer_segments', label: 'Customer Segments', badgeKey: 'clarity' },
          { key: 'cost_awareness', label: 'Cost Awareness', badgeKey: 'clarity' },
          { key: 'unit_economics', label: 'Unit Economics', badgeKey: 'viability' },
        ].map(({ key, label, badgeKey }) => {
          const comp = components[key];
          if (!comp) return null;
          const badgeVal = comp[badgeKey];
          return (
            <div key={key} className="framework-component" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', margin: 0 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-sm)' }}>
                <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem' }}>{label}</span>
                <span style={{
                  fontSize: '0.625rem',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-full)',
                  background: badgeVal === 'clear' || badgeVal === 'viable' ? 'rgba(16, 185, 129, 0.1)' :
                    badgeVal === 'missing' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: badgeVal === 'clear' || badgeVal === 'viable' ? 'var(--accent-400)' :
                    badgeVal === 'missing' ? 'var(--danger-400)' : 'var(--warm-400)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}>
                  {badgeVal}
                </span>
              </div>
              <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.5, margin: 0 }}>{comp.assessment}</p>
            </div>
          );
        })}
      </div>
    );
  }

  if (framework === 'Risk Assessment' && risks) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-md)' }}>
          {risks.map((risk, i) => (
            <div key={i} className="framework-component" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', margin: 0 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-sm)' }}>
                <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem' }}>{risk.category} risk</span>
                <div className="flex gap-xs items-center">
                  <span style={{
                    fontSize: '0.625rem',
                    padding: '2px 6px',
                    borderRadius: 'var(--radius-full)',
                    background: risk.severity === 'high' ? 'rgba(244, 63, 94, 0.1)' :
                      risk.severity === 'medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                    color: risk.severity === 'high' ? 'var(--danger-400)' :
                      risk.severity === 'medium' ? 'var(--warm-400)' : 'var(--accent-400)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}>
                    {risk.likelihood}
                  </span>
                  {!risk.acknowledged_in_pitch && (
                    <span style={{
                      fontSize: '0.625rem',
                      padding: '2px 6px',
                      borderRadius: 'var(--radius-full)',
                      background: 'rgba(244, 63, 94, 0.08)',
                      color: 'var(--danger-400)',
                      fontWeight: 600,
                      textTransform: 'uppercase'
                    }}>
                      Unstated
                    </span>
                  )}
                </div>
              </div>
              <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.5, margin: 0 }}>{risk.description}</p>
            </div>
          ))}
        </div>
        {fw.top_risk && (
          <div style={{
            padding: 'var(--space-md)',
            background: 'rgba(244, 63, 94, 0.04)',
            border: '1px solid rgba(244, 63, 94, 0.12)',
            borderRadius: 'var(--radius-md)',
          }}>
            <span className="text-xs font-bold" style={{ color: 'var(--danger-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              CRITICAL THREAT REGISTERED
            </span>
            <p className="text-sm" style={{ color: 'var(--text-secondary)', marginTop: '4px', margin: 0, lineHeight: 1.5 }}>
              {fw.top_risk}
            </p>
          </div>
        )}
      </div>
    );
  }

  // Fallback: render components as key-value
  if (components) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
        {Object.entries(components).map(([key, val]) => (
          <div key={key} className="framework-component" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', margin: 0 }}>
            <span className="framework-component-label" style={{ color: 'var(--primary-400)', fontWeight: 700, fontSize: '0.75rem' }}>{key.replace(/_/g, ' ')}</span>
            <p className="framework-component-text" style={{ fontSize: '0.8125rem', lineHeight: 1.5, marginTop: '4px', margin: 0 }}>
              {typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)}
            </p>
          </div>
        ))}
      </div>
    );
  }

  return null;
}
