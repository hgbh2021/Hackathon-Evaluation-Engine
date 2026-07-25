import { useState, useEffect } from 'react';
import { getHistory, getHackathonResults, deleteHackathonResult } from '../api';
import { Sliders, Trash2, Plus, ArrowRight, History, Sparkles } from 'lucide-react';

export default function HackathonSetup({ initialProblemStatement, initialCriteria, onComplete, onLoadSavedSession }) {
  const [problemStatement, setProblemStatement] = useState(initialProblemStatement || '');
  const [criteria, setCriteria] = useState(initialCriteria.map(c => ({ ...c })));
  const [newCriterionName, setNewCriterionName] = useState('');
  const [newCriterionDesc, setNewCriterionDesc] = useState('');
  const [savedSessions, setSavedSessions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistoryList = async () => {
    try {
      const data = await getHistory();
      if (data && data.hackathon) {
        setSavedSessions(data.hackathon);
      }
    } catch {
      // Ignore background fetch error
    }
  };

  useEffect(() => {
    loadHistoryList();
  }, []);

  const handleLoadSession = async (problemSlug) => {
    setLoadingHistory(true);
    try {
      const resultsList = await getHackathonResults(problemSlug);
      if (resultsList && resultsList.length > 0) {
        const ps = resultsList[0].problemStatement || problemStatement;
        onLoadSavedSession({ problemStatement: ps, results: resultsList });
      } else {
        alert('No saved submissions found for this session.');
      }
    } catch (err) {
      alert('Failed to load saved session: ' + err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDeleteSession = async (problemSlug, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this hackathon evaluation session and all its submissions?')) return;
    try {
      await deleteHackathonResult(problemSlug);
      setSavedSessions(prev => prev.filter(item => item.problemSlug !== problemSlug));
    } catch (err) {
      alert('Failed to delete session: ' + err.message);
    }
  };

  const handleWeightChange = (index, value) => {
    const updated = [...criteria];
    updated[index].weight = parseFloat(value) || 0;
    setCriteria(updated);
  };

  const handleRemoveCriterion = (index) => {
    if (criteria.length <= 1) return;
    setCriteria(criteria.filter((_, i) => i !== index));
  };

  const handleAddCriterion = () => {
    if (!newCriterionName.trim()) return;
    setCriteria([
      ...criteria,
      {
        name: newCriterionName.trim(),
        description: newCriterionDesc.trim() || `Evaluate the submission on: ${newCriterionName.trim()}`,
        weight: 1.0,
      },
    ]);
    setNewCriterionName('');
    setNewCriterionDesc('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!problemStatement.trim()) return;
    onComplete({ problemStatement: problemStatement.trim(), criteria });
  };

  const isValid = problemStatement.trim().length > 0;

  return (
    <div className="w-full">
      {/* Page Header */}
      <div style={{ marginBottom: 'var(--space-2xl)' }}>
        <div className="flex items-center gap-sm" style={{ marginBottom: 'var(--space-sm)' }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '28px',
            height: '28px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-info-subtle)',
            border: '1px solid var(--border-info-subtle)',
            fontSize: '0.8125rem',
            color: 'var(--text-accent)',
            fontWeight: 800,
          }}>1</span>
          <span className="text-xs text-muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Step 1 of 2 • Setup Environment</span>
        </div>
        <h1 className="gradient-text" style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 'var(--space-xs)' }}>
          Hackathon Rubric Setup
        </h1>
        <p className="text-sm text-muted">Configure the target problem statement and calibrate evaluation dimension weights.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="split-layout" style={{ marginBottom: 'var(--space-2xl)' }}>
          {/* Left Panel: Problem Statement Input */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="form-group" style={{ height: '100%' }}>
              <label className="form-label" htmlFor="problem-statement">
                Problem Statement Context
                <span className="label-hint">— baseline for LLM judge</span>
              </label>
              <textarea
                id="problem-statement"
                className="form-textarea"
                style={{ flex: 1, minHeight: '340px', fontSize: '0.9375rem', lineHeight: 1.6 }}
                placeholder="Paste the details of the hackathon problem statement, requirements, and restrictions here. The AI evaluation engine uses this baseline context to score every project submission."
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                rows={12}
              />
            </div>

            {savedSessions.length > 0 && (
              <div style={{ marginTop: 'var(--space-lg)', padding: 'var(--space-md)', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-secondary)' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="flex items-center gap-xs">
                    <History size={16} />
                    <span>Saved Sessions ({savedSessions.length})</span>
                  </span>
                  <span className="text-xs text-muted text-mono" style={{ textTransform: 'none', fontWeight: 400 }}>Instant reload</span>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', maxHeight: '240px', overflowY: 'auto' }}>
                  {savedSessions.map((item) => (
                    <div
                      key={item.problemSlug}
                      onClick={() => handleLoadSession(item.problemSlug)}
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
                          <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                            {item.problemStatement ? item.problemStatement.substring(0, 45) + '...' : item.problemSlug}
                          </span>
                          <span className="text-xs text-muted text-mono">{item.date}</span>
                        </div>
                        <p className="text-xs text-muted" style={{ margin: '2px 0 0 0' }}>
                          {item.count} submission{item.count !== 1 ? 's' : ''} evaluated
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteSession(item.problemSlug, e)}
                        className="btn btn-ghost btn-sm"
                        title="Delete evaluation session"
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

          {/* Right Panel: Rubric Config List */}
          <div>
            <h3 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sliders size={16} />
              <span>Evaluation Dimensions</span>
            </h3>
            
            {/* Criteria rows cards list */}
            <div className="flex flex-col gap-sm" style={{ marginBottom: 'var(--space-md)' }}>
              {criteria.map((c, i) => (
                <div key={i} className="card" style={{
                  padding: 'var(--space-md)',
                  background: 'var(--bg-card)',
                  borderColor: 'var(--border-secondary)',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-md)'
                }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2px' }}>{c.name}</h4>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', lineHeight: 1.4 }}>
                      {c.description}
                    </p>
                  </div>
                  
                  {/* Weight Input Box */}
                  <div className="flex flex-col items-center gap-xs" style={{ flexShrink: 0 }}>
                    <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700 }}>Weight</span>
                    <input
                      type="number"
                      className="form-input weight-input"
                      style={{
                        width: '72px',
                        textAlign: 'center',
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        padding: '6px',
                        background: 'var(--bg-secondary)',
                        borderColor: 'var(--border-primary)',
                        borderRadius: 'var(--radius-md)'
                      }}
                      value={c.weight}
                      onChange={(e) => handleWeightChange(i, e.target.value)}
                      min="0.1"
                      max="10"
                      step="any"
                    />
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveCriterion(i)}
                    title="Remove criterion"
                    disabled={criteria.length <= 1}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--danger-400)',
                      cursor: criteria.length > 1 ? 'pointer' : 'not-allowed',
                      opacity: criteria.length > 1 ? 0.7 : 0.2,
                      padding: '4px',
                      transition: 'opacity var(--duration-fast)',
                      flexShrink: 0
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            {/* Add custom criterion box */}
            <div className="card" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-secondary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-md)' }}>
              <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={15} />
                <span>Add Custom Rubric Criterion</span>
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Criterion Name (e.g. UX Excellence)"
                  value={newCriterionName}
                  onChange={(e) => setNewCriterionName(e.target.value)}
                  style={{ fontSize: '0.875rem', padding: '10px 14px' }}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Justification guidance details..."
                  value={newCriterionDesc}
                  onChange={(e) => setNewCriterionDesc(e.target.value)}
                  style={{ fontSize: '0.875rem', padding: '10px 14px' }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAddCriterion}
                  disabled={!newCriterionName.trim()}
                  style={{ width: 'fit-content', alignSelf: 'flex-end', padding: '8px 16px' }}
                >
                  <Plus size={14} />
                  <span>Add Dimension</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Form Submission footer */}
        <div style={{
          borderTop: '1px solid var(--border-secondary)',
          paddingTop: 'var(--space-lg)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-md)'
        }}>
          <p className="text-sm text-muted">
            {criteria.length} dimensions configured • Total weight sum: <span style={{ color: 'var(--text-accent)', fontWeight: 700 }}>{criteria.reduce((s, c) => s + c.weight, 0).toFixed(1)}</span>
          </p>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={!isValid}
            id="start-evaluation"
            style={{ cursor: isValid ? 'pointer' : 'not-allowed' }}
          >
            <span>Next: Submission Entry</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
