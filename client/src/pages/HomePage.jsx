import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="page">
      <div className="container">
        {/* Split Hero Section */}
        <div className="split-layout hero-layout" style={{ alignItems: 'center', marginBottom: 'var(--space-2xl)' }}>
          {/* Hero Left: Text & CTA */}
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-sm)',
              padding: '6px 16px',
              background: 'var(--bg-info-subtle)',
              border: '1px solid var(--border-info-subtle)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.8125rem',
              color: 'var(--text-accent)',
              fontWeight: 600,
              marginBottom: 'var(--space-lg)',
              letterSpacing: 0
            }}>
              LLM-as-a-Judge evaluation suite
            </div>
            
            <h1 className="gradient-text" style={{
              fontSize: 'clamp(2.35rem, 5.2vw, 3.85rem)',
              fontWeight: 800,
              letterSpacing: 0,
              lineHeight: 1.1,
              marginBottom: 'var(--space-md)',
            }}>
              Remove Bias From<br />Idea Evaluation
            </h1>
            
            <p style={{
              fontSize: '1.125rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              marginBottom: 'var(--space-xl)',
              maxWidth: '540px'
            }}>
              Score hackathon submissions with isolated multi-criteria rubrics, or analyze startup pitches through rigorous institutional evaluation frameworks. High-precision analysis tailored to remove subjectiveness.
            </p>

            <div className="flex gap-md" style={{ flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/hackathon')} className="btn btn-primary btn-lg">
                Evaluate Hackathon
              </button>
              <button onClick={() => navigate('/startup')} className="btn btn-secondary btn-lg">
                Analyze Pitch
              </button>
            </div>
          </div>

          {/* Hero Right: Showcase Illustration */}
          <div style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            {/* Ambient Backlight Glow */}
            <div style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              background: 'var(--gradient-glow)',
              filter: 'blur(30px)',
              zIndex: 0,
              pointerEvents: 'none'
            }} />
            
            <div className="card" style={{
              padding: 'var(--space-md)',
              background: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 1,
              maxWidth: '440px',
              animation: 'float 6s ease-in-out infinite'
            }}>
              <img 
                src="/nano-banana-hero.png" 
                alt="Banana Analyzer 3000 Tech Illustration" 
                style={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: 'var(--radius-lg)',
                  display: 'block',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)'
                }}
              />
              <div style={{ 
                marginTop: 'var(--space-sm)', 
                textAlign: 'center',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                color: 'var(--text-accent)'
              }}>
                Evaluation engine active
              </div>
            </div>
          </div>
        </div>

        {/* Mode Cards Header */}
        <div className="text-center" style={{ marginBottom: 'var(--space-xl)', marginTop: 'var(--space-3xl)' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: 'var(--space-xs)' }}>Select Evaluation Protocol</h2>
          <p className="text-sm">Choose the framework tailored to your idea structure</p>
        </div>

        {/* Mode Selection Cards */}
        <div className="grid-2" style={{ margin: '0 auto var(--space-3xl)' }}>
          {/* Hackathon Card */}
          <div
            className="mode-card"
            onClick={() => navigate('/hackathon')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/hackathon'); } }}
            tabIndex={0}
            role="button"
            id="mode-hackathon"
          >
            <div className="mode-card-icon">01</div>
            <h2>Hackathon Evaluation</h2>
            <p>Decompose submitted projects into individual rubric criteria. Score submissions on a calibrated scale (1-10) with multi-weight scoring.</p>
            <ul className="mode-card-features">
              <li>5 default evaluation dimensions</li>
              <li>Custom criterion config & weights</li>
              <li>Per-criterion reasoning logs</li>
              <li>Auto-compiled sorted leaderboard</li>
            </ul>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--text-accent)' }}>
              Get Started <span className="arrow" style={{ transition: 'transform var(--duration-fast) var(--ease-out)', display: 'inline-block' }}>→</span>
            </div>
          </div>

          {/* Startup Card */}
          <div
            className="mode-card"
            onClick={() => navigate('/startup')}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/startup'); } }}
            tabIndex={0}
            role="button"
            id="mode-startup"
          >
            <div className="mode-card-icon">02</div>
            <h2>Startup Pitch Analysis</h2>
            <p>Submit startup descriptions and pitch texts to run institutional metrics across multiple business analysis frameworks.</p>
            <ul className="mode-card-features">
              <li>RICE Score scoring engine</li>
              <li>TAM/SAM/SOM market sizing</li>
              <li>Porter&apos;s Five Forces competitive moat</li>
              <li>Risk Matrix severity & likelihood review</li>
            </ul>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--text-accent)' }}>
              Get Started <span className="arrow" style={{ transition: 'transform var(--duration-fast) var(--ease-out)', display: 'inline-block' }}>→</span>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div style={{
          borderTop: '1px solid var(--border-secondary)',
          paddingTop: 'var(--space-3xl)',
          margin: '0 auto',
          textAlign: 'center',
        }}>
          <h3 style={{ marginBottom: 'var(--space-xl)', color: 'var(--text-secondary)', letterSpacing: '0.05em', fontSize: '1.1rem' }}>EVALUATION PROCESS WORKFLOW</h3>
          <div className="grid-3">
            {[
              { icon: '01', title: 'Input Source Data', desc: 'Paste the source hackathon problem description or startup pitch details.' },
              { icon: '02', title: 'Dimension Splitting', desc: 'The engine distributes criteria across separate, parallel LLM evaluators.' },
              { icon: '03', title: 'Verdict Synthesis', desc: 'Results compile into structured scorecards, weights, and recommendation paths.' },
            ].map((step, i) => (
              <div key={i} className="card" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-lg)' }}>
                <div className="process-index">{step.icon}</div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: 'var(--space-xs)', color: 'var(--text-primary)' }}>{step.title}</h4>
                <p className="text-sm" style={{ color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Floating animation keyframes embedded in CSS */}
      <style>{`
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
      `}</style>
    </div>
  );
}
