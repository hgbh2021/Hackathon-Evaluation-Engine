import { getScoreClass } from '../utils';

export default function ScoreBadge({ score, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'score-badge-sm' : size === 'lg' ? 'score-badge-lg' : '';
  const scoreClass = getScoreClass(score);

  return (
    <span className={`score-badge ${sizeClass} ${scoreClass}`}>
      {typeof score === 'number' ? score.toFixed(score % 1 ? 1 : 0) : score}
    </span>
  );
}
