import { useState, useCallback } from 'react';
import { DEFAULT_CRITERIA } from '../utils';
import HackathonSetup from './HackathonSetup';
import HackathonEvaluate from './HackathonEvaluate';
import HackathonLeaderboard from './HackathonLeaderboard';

/**
 * Hackathon flow controller — manages state across Setup → Evaluate → Leaderboard.
 */
export default function HackathonPage() {
  const [step, setStep] = useState('setup'); // 'setup' | 'evaluate' | 'leaderboard'
  const [problemStatement, setProblemStatement] = useState('');
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA.map(c => ({ ...c })));
  const [results, setResults] = useState([]);

  const handleSetupComplete = useCallback(({ problemStatement: ps, criteria: cr }) => {
    setProblemStatement(ps);
    setCriteria(cr);
    setStep('evaluate');
  }, []);

  const handleLoadSavedSession = useCallback(({ problemStatement: ps, results: resList }) => {
    setProblemStatement(ps);
    setResults(resList);
    setStep('leaderboard');
  }, []);

  const handleResultAdded = useCallback((result) => {
    setResults(prev => [...prev, result]);
  }, []);

  const handleViewLeaderboard = useCallback(() => {
    setStep('leaderboard');
  }, []);

  const handleBackToEvaluate = useCallback(() => {
    setStep('evaluate');
  }, []);

  const handleReset = useCallback(() => {
    setStep('setup');
    setProblemStatement('');
    setCriteria(DEFAULT_CRITERIA.map(c => ({ ...c })));
    setResults([]);
  }, []);

  return (
    <div className="page">
      <div className="container">
        {step === 'setup' && (
          <HackathonSetup
            initialProblemStatement={problemStatement}
            initialCriteria={criteria}
            onComplete={handleSetupComplete}
            onLoadSavedSession={handleLoadSavedSession}
          />
        )}
        {step === 'evaluate' && (
          <HackathonEvaluate
            problemStatement={problemStatement}
            criteria={criteria}
            results={results}
            onResultAdded={handleResultAdded}
            onViewLeaderboard={handleViewLeaderboard}
            onBack={() => setStep('setup')}
          />
        )}
        {step === 'leaderboard' && (
          <HackathonLeaderboard
            results={results}
            criteria={criteria}
            onBack={handleBackToEvaluate}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  );
}
