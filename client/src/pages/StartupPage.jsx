import { useState, useEffect } from 'react';
import { analyzePitch, getHistory, getStartupResult, deleteStartupResult } from '../api';
import { getInvestibilityLabel, formatTime } from '../utils';
import ScoreBadge from '../components/ScoreBadge';
import LoadingOverlay from '../components/LoadingOverlay';
import { Rocket, Plus, History, Trash2, CheckCircle2, AlertTriangle, ShieldAlert, Layers, TrendingUp, BarChart2, Target, DollarSign, Activity, ArrowRight, Search, Play } from 'lucide-react';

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
    'RICE': <Target size={16} />,
    'Market Viability': <TrendingUp size={16} />,
    'Competitive Moat': <ShieldAlert size={16} />,
    'Business Model Coherence': <DollarSign size={16} />,
    'Risk Assessment': <AlertTriangle size={16} />,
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
              <h1 className="gradient-text" style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: 'var(--space-xs)' }}>
                Pitch Analysis Report
              </h1>
              <p className="text-sm text-muted text-mono">
                {result.pitchId} • {formatTime(result.evaluationTime)} • {result.tokenUsage} tokens
              </p>
            </div>
            <button className="btn btn-secondary" onClick={handleReset}>
              <Plus size={16} />
              <span>Analyze New Pitch</span>
            </button>
          </div>

          {/* Verdict Section */}
          <div className="card card-elevated" style={{ marginBottom: 'var(--space-xl)', background: 'var(--bg-card)', borderColor: 'var(--border-primary)', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)', marginBottom: 'var(--space-md)', flexWrap: 'wrap' }}>
              <ScoreBadge score={result.verdict.overall_confidence} size="lg" />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap', marginBottom: 'var(--space-xs)' }}>
                  <h2 style={{ margin: 0, fontSize: '1.45rem', color: 'var(--text-primary)', fontWeight: 800 }}>{result.verdict.one_liner}</h2>
                </div>
                <span className={`invest-badge invest-${result.verdict.investibility}`}>
                  {getInvestibilityLabel(result.verdict.investibility)}
                </span>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem', marginBottom: 'var(--space-lg)' }}>
              {result.verdict.executive_summary}
            </p>

            <div className="grid-2" style={{ marginBottom: 'var(--space-md)' }}>
              <div style={{ background: 'var(--bg-success-subtle)', border: '1px solid var(--border-success-subtle)', padding: 'var(--space-md)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--accent-400)', fontWeight: 800, letterSpacing: '0.06em', marginBottom: '6px' }}>
                  <CheckCircle2 size={15} />
                  <span>PROCEED IF</span>
                </div>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>{result.verdict.proceed_if}</p>
              </div>
              <div style={{ background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', padding: 'var(--space-md)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--danger-400)', fontWeight: 800, letterSpacing: '0.06em', marginBottom: '6px' }}>
                  <AlertTriangle size={15} />
                  <span>WALK AWAY IF</span>
                </div>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>{result.verdict.walk_away_if}</p>
              </div>
            </div>

            {/* Claims Credibility Summary */}
            {result.deepAnalysis?.claims?.summary && (
              <div style={{
                padding: 'var(--space-md)',
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-secondary)',
                marginBottom: 'var(--space-md)',
              }}>
                <div className="text-xs font-bold flex items-center gap-xs" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                  <CheckCircle2 size={15} />
                  <span>Claim Credibility Analysis ({result.deepAnalysis.claims.totalClaims} claims)</span>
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
                      <span className="text-mono font-bold text-sm" style={{ color }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Gaps */}
            {result.deepAnalysis?.keyGaps?.length > 0 && (
              <div style={{
                padding: 'var(--space-md)',
                background: 'rgba(244, 63, 94, 0.05)',
                border: '1px solid rgba(244, 63, 94, 0.2)',
                borderRadius: 'var(--radius-lg)',
              }}>
                <div className="text-xs font-bold flex items-center gap-xs" style={{ color: 'var(--danger-400)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-sm)' }}>
                  <AlertTriangle size={15} />
                  <span>Key Gaps Identified</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  {result.deepAnalysis.keyGaps.map((gap, i) => (
                    <li key={i} className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '4px' }}>{gap}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Framework Tabs Navigation */}
          <div style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            marginBottom: 'var(--space-lg)',
            paddingBottom: '4px',
          }}>
            {result.frameworks.map((fw) => {
              const active = fw.framework === activeTab;
              return (
                <button
                  key={fw.framework}
                  onClick={() => setActiveTab(fw.framework)}
                  className="btn"
                  style={{
                    background: active ? 'var(--gradient-primary)' : 'var(--bg-card)',
                    color: active ? 'var(--text-on-primary)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'transparent' : 'var(--border-secondary)'}`,
                    borderRadius: 'var(--radius-full)',
                    padding: '8px 18px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                  }}
                >
                  {frameworkIcons[fw.framework] || <Layers size={16} />}
                  <span>{fw.framework}</span>
                </button>
              );
            })}
          </div>

          {/* Active Framework Content Render */}
          {currentFw && (
            <div className="card card-elevated" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)' }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-lg)', borderBottom: '1px solid var(--border-secondary)', paddingBottom: 'var(--space-md)' }}>
                <div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>{currentFw.framework}</h3>
                  <p className="text-sm text-muted" style={{ marginTop: '2px' }}>Institutional evaluation framework breakdown</p>
                </div>
                {currentFw.score !== undefined && (
                  <ScoreBadge score={currentFw.score} size="lg" />
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
                {Object.entries(currentFw.metrics || {}).map(([key, val]) => (
                  <div key={key} style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-secondary)' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', textTransform: 'capitalize' }}>
                      {key.replace(/_/g, ' ')}
                    </h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>
                      {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                    </p>
                  </div>
                ))}
              </div>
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
              padding: '6px 14px',
              background: 'var(--bg-info-subtle)',
              border: '1px solid var(--border-info-subtle)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.8125rem',
              color: 'var(--text-accent)',
              fontWeight: 700,
              width: 'fit-content',
              marginBottom: 'var(--space-md)'
            }}>
              <Rocket size={15} />
              <span>Analytical Suite</span>
            </div>
            
            <h1 className="gradient-text" style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 'var(--space-md)' }}>
              Startup Pitch Analysis
            </h1>
            
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 'var(--space-xl)', fontSize: '1rem' }}>
              Evaluate your business concept across 5 distinct institutional review models. The evaluator decomposes statements to grade market depth, strategic defense layers, and prioritize product metrics.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              {[
                { label: 'RICE Score Metric', desc: 'Grades customer Reach, user Impact, score Confidence, and relative design Effort.' },
                { label: 'TAM / SAM / SOM', desc: 'Estimates market volumes and validates plausibility bounds on sizing claims.' },
                { label: 'Competitive Defensibility', desc: 'Applies Porter\'s Forces to map threats, substitution risks, and buyer powers.' },
                { label: 'Business Model Integrity', desc: 'Verifies revenue clarity, segment alignments, cost assumptions, and unit economics.' }
              ].map((fw, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-start' }}>
                  <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'var(--bg-info-subtle)', color: 'var(--text-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.75rem', flexShrink: 0, marginTop: '2px' }}>
                    ✓
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{fw.label}</h4>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.5 }}>{fw.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {savedHistory.length > 0 && (
              <div style={{ marginTop: 'var(--space-xl)', padding: 'var(--space-md)', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-secondary)' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="flex items-center gap-xs">
                    <History size={16} />
                    <span>Saved Pitch History ({savedHistory.length})</span>
                  </span>
                  <span className="text-xs text-muted text-mono" style={{ textTransform: 'none', fontWeight: 400 }}>Instant test</span>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', maxHeight: '320px', overflowY: 'auto' }}>
                  {savedHistory.map((item) => (
                    <div
                      key={item.file}
                      onClick={() => handleLoadSavedResult(item.file)}
                      style={{
                        padding: 'var(--space-sm) var(--space-md)',
                        background: 'var(--bg-secondary)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        transition: 'all var(--duration-fast)',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0, paddingRight: '8px' }}>
                        <div className="flex items-center gap-sm" style={{ flexWrap: 'wrap' }}>
                          <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{item.pitchId}</span>
                          <span className="text-xs text-muted text-mono">{item.date}</span>
                        </div>
                        {item.oneLiner && (
                          <p className="text-xs text-muted truncate" style={{ margin: '2px 0 0 0' }}>{item.oneLiner}</p>
                        )}
                      </div>
                      <button
                        onClick={(e) => handleDeleteSavedResult(item.file, e)}
                        className="btn btn-ghost btn-sm"
                        title="Delete evaluation record"
                        style={{ color: 'var(--danger-400)', padding: '6px', flexShrink: 0 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Glass form card */}
          <div className="card card-elevated" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', padding: 'var(--space-xl)', borderRadius: 'var(--radius-xl)' }}>
            <form onSubmit={handleAnalyze}>
              <div className="form-group" style={{ marginBottom: 'var(--space-md)' }}>
                <label className="form-label" htmlFor="pitch-id">
                  Pitch Identifier
                  <span className="label-hint">— internal label</span>
                </label>
                <input
                  id="pitch-id"
                  type="text"
                  className="form-input text-mono"
                  placeholder="SmartInventory v1.0"
                  value={pitchId}
                  onChange={(e) => setPitchId(e.target.value)}
                  style={{ fontWeight: 600 }}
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
                  style={{ minHeight: '260px', fontSize: '0.9375rem', lineHeight: 1.6 }}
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
                  border: '1px solid rgba(244, 63, 94, 0.2)',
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
                id="analyze-pitch-btn"
                style={{ cursor: pitchText.trim() ? 'pointer' : 'not-allowed' }}
              >
                <Play size={18} />
                <span>Run Institutional Pitch Analysis</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
