import { useState } from 'react';

export default function HackathonSetup({ initialProblemStatement, initialCriteria, onComplete }) {
  const [problemStatement, setProblemStatement] = useState(initialProblemStatement || '');
  const [criteria, setCriteria] = useState(initialCriteria.map(c => ({ ...c })));
  const [newCriterionName, setNewCriterionName] = useState('');
  const [newCriterionDesc, setNewCriterionDesc] = useState('');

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
            fontWeight: 700,
          }}>1</span>
          <span className="text-xs text-muted" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Step 1 of 2 • Setup Environment</span>
        </div>
        <h1 className="gradient-text" style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: 'var(--space-xs)' }}>
          Hackathon Rubric Setup
        </h1>
        <p className="text-sm">Configure the target problem statement and calibrate evaluation dimension weights.</p>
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
                style={{ flex: 1, minHeight: '340px', fontSize: '0.875rem', lineHeight: 1.6 }}
                placeholder="Paste the details of the hackathon problem statement, requirements, and restrictions here. The AI evaluation engine uses this baseline context to score every project submission."
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                rows={12}
              />
            </div>
          </div>

          {/* Right Panel: Rubric Config List */}
          <div>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)' }}>
              Evaluation Dimensions
            </h3>
            
            {/* Criteria rows cards list */}
            <div className="flex flex-col gap-sm" style={{ marginBottom: 'var(--space-md)' }}>
              {criteria.map((c, i) => (
                <div key={i} className="card" style={{
                  padding: 'var(--space-md)',
                  background: 'var(--bg-card)',
                  borderColor: 'var(--border-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-md)'
                }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>{c.name}</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', lineHeight: 1.4 }}>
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
                        width: '70px',
                        textAlign: 'center',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        padding: '6px',
                        background: 'var(--bg-secondary)',
                        borderColor: 'var(--border-primary)',
                        borderRadius: 'var(--radius-sm)'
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
                      fontSize: '1.25rem',
                      cursor: criteria.length > 1 ? 'pointer' : 'not-allowed',
                      opacity: criteria.length > 1 ? 0.7 : 0.3,
                      padding: '4px',
                      transition: 'opacity var(--duration-fast)',
                      flexShrink: 0
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            {/* Add custom criterion box */}
            <div className="card" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-secondary)', padding: 'var(--space-md)' }}>
              <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-md)' }}>
                + Add Custom Rubric Criterion
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Criterion Name (e.g. UX Excellence)"
                  value={newCriterionName}
                  onChange={(e) => setNewCriterionName(e.target.value)}
                  style={{ fontSize: '0.8125rem', padding: '10px' }}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Justification guidance details..."
                  value={newCriterionDesc}
                  onChange={(e) => setNewCriterionDesc(e.target.value)}
                  style={{ fontSize: '0.8125rem', padding: '10px' }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAddCriterion}
                  disabled={!newCriterionName.trim()}
                  style={{ width: 'fit-content', alignSelf: 'flex-end', padding: '6px 16px' }}
                >
                  Add Dimension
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
            {criteria.length} dimensions configured • Total weight sum: <span style={{ color: 'var(--text-accent)', fontWeight: 600 }}>{criteria.reduce((s, c) => s + c.weight, 0).toFixed(1)}</span>
          </p>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={!isValid}
            id="start-evaluation"
            style={{ cursor: isValid ? 'pointer' : 'not-allowed' }}
          >
            Next: Submission Entry
          </button>
        </div>
      </form>
    </div>
  );
}
