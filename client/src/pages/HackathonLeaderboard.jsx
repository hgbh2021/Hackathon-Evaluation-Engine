import { useState, Fragment } from 'react';
import ScoreBadge from '../components/ScoreBadge';

export default function HackathonLeaderboard({ results, criteria, onBack, onReset }) {
  const [sortBy, setSortBy] = useState('weightedScore');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedRow, setExpandedRow] = useState(null);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
  };

  const sorted = [...results].sort((a, b) => {
    let aVal, bVal;
    if (sortBy === 'weightedScore') {
      aVal = a.weightedScore;
      bVal = b.weightedScore;
    } else if (sortBy === 'submissionId') {
      aVal = a.submissionId;
      bVal = b.submissionId;
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    } else {
      // Criterion sort
      const aScore = a.criteriaScores.find(c => c.criterion === sortBy);
      const bScore = b.criteriaScores.find(c => c.criterion === sortBy);
      aVal = aScore?.score || 0;
      bVal = bScore?.score || 0;
    }
    return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
  });

  const getSortIcon = (column) => {
    if (sortBy !== column) return '↕';
    return sortDir === 'desc' ? '↓' : '↑';
  };

  // Modern rank badge render helper
  const renderRankBadge = (rank) => {
    if (rank === 0) return <span style={{ color: 'var(--text-accent)', fontSize: '0.875rem', fontWeight: 700 }}>1</span>;
    if (rank === 1) return <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 700 }}>2</span>;
    if (rank === 2) return <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 700 }}>3</span>;
    return <span style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>{rank + 1}</span>;
  };

  return (
    <div style={{ animation: 'fadeIn var(--duration-normal)' }}>
      {/* Header section */}
      <div style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="flex items-center gap-sm" style={{ marginBottom: 'var(--space-sm)' }}>
          <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ paddingLeft: 0 }}>← Back to evaluation</button>
        </div>
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <h1 className="gradient-text" style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>
              Leaderboard
            </h1>
            <p className="text-sm text-muted" style={{ marginTop: '2px' }}>{results.length} submissions evaluated and aggregated</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onReset} style={{ border: '1px solid rgba(244,63,94,0.3)', color: 'var(--danger-400)', background: 'rgba(244,63,94,0.04)' }}>
            Reset Session
          </button>
        </div>
      </div>

      {/* Leaderboard Table Glass Container */}
      <div className="card" style={{ padding: 0, overflow: 'auto', background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '50px', textAlign: 'center' }}>Rank</th>
              <th
                className={sortBy === 'submissionId' ? 'sorted' : ''}
                onClick={() => handleSort('submissionId')}
                style={{ cursor: 'pointer' }}
              >
                Submission {getSortIcon('submissionId')}
              </th>
              {criteria.map(c => (
                <th
                  key={c.name}
                  className={sortBy === c.name ? 'sorted' : ''}
                  onClick={() => handleSort(c.name)}
                  style={{ textAlign: 'center', cursor: 'pointer' }}
                >
                  {c.name.split(' ')[0]} {getSortIcon(c.name)}
                </th>
              ))}
              <th
                className={sortBy === 'weightedScore' ? 'sorted' : ''}
                onClick={() => handleSort('weightedScore')}
                style={{ textAlign: 'center', cursor: 'pointer' }}
              >
                Total Score {getSortIcon('weightedScore')}
              </th>
              <th>Verdict</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((result, rank) => (
              <Fragment key={result.submissionId}>
                <tr
                  onClick={() => setExpandedRow(expandedRow === result.submissionId ? null : result.submissionId)}
                  style={{
                    cursor: 'pointer',
                    background: rank === 0 ? 'var(--bg-info-subtle)' : '',
                    borderLeft: rank === 0 ? '3px solid var(--text-accent)' : '',
                    transition: 'all var(--duration-fast)'
                  }}
                >
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {renderRankBadge(rank)}
                  </td>
                  <td>
                    <span style={{ fontWeight: 600, color: rank === 0 ? 'var(--text-accent)' : 'var(--text-primary)' }}>
                      {result.submissionId}
                    </span>
                  </td>
                  {criteria.map(c => {
                    const cs = result.criteriaScores.find(s => s.criterion === c.name);
                    return (
                      <td key={c.name} style={{ textAlign: 'center' }}>
                        <ScoreBadge score={cs?.score || 0} size="sm" />
                      </td>
                    );
                  })}
                  <td style={{ textAlign: 'center' }}>
                    <ScoreBadge score={result.weightedScore} size={rank === 0 ? 'md' : 'sm'} />
                  </td>
                  <td>
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {result.verdict}
                    </span>
                  </td>
                </tr>
                
                {/* Redesigned Expand Drawer */}
                {expandedRow === result.submissionId && (
                  <tr key={`${result.submissionId}-expanded`}>
                    <td colSpan={criteria.length + 4} style={{ padding: 0, background: 'var(--bg-secondary)' }}>
                      <div style={{
                        padding: 'var(--space-xl)',
                        animation: 'slideDown var(--duration-normal) var(--ease-out)',
                      }}>
                        <div className="grid-2">
                          {/* Left Column: Criteria Justification Stack */}
                          <div>
                            <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)' }}>
                              Isolated Dimension Justifications
                            </h4>
                            <div className="flex flex-col gap-sm">
                              {result.criteriaScores.map((cs, i) => (
                                <div key={i} className="flex gap-md items-start" style={{
                                  background: 'var(--bg-tertiary)',
                                  padding: 'var(--space-sm) var(--space-md)',
                                  borderRadius: 'var(--radius-md)',
                                  border: '1px solid var(--border-secondary)'
                                }}>
                                  <ScoreBadge score={cs.score} size="sm" />
                                  <div style={{ flex: 1 }}>
                                    <div className="flex justify-between items-center" style={{ marginBottom: '2px' }}>
                                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{cs.criterion}</span>
                                      <span className="text-xs text-muted font-mono">Weight: ×{cs.weight}</span>
                                    </div>
                                    <p className="text-xs text-muted" style={{ lineHeight: 1.4, margin: 0 }}>{cs.justification}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Right Column: Synthesized Feedback Card */}
                          <div>
                            <h4 style={{ fontSize: '0.8125rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--space-md)' }}>
                              Synthesizer Synthesis Log
                            </h4>
                            <div style={{
                              padding: 'var(--space-md)',
                              background: 'var(--gradient-card)',
                              border: '1px solid var(--border-primary)',
                              borderRadius: 'var(--radius-md)',
                              height: 'fit-content'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: '8px' }}>
                                <span className="text-xs font-bold" style={{ color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VERDICT:</span>
                                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{result.verdict}</span>
                              </div>
                              <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                                {result.overallFeedback}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
