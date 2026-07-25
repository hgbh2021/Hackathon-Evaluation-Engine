import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, ShieldCheck, Trophy, Rocket, Cpu, Layers, Activity } from 'lucide-react';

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
              fontWeight: 700,
              marginBottom: 'var(--space-lg)',
              letterSpacing: '0.02em'
            }}>
              <Sparkles size={14} />
              <span>LLM-as-a-Judge Evaluation Suite</span>
            </div>
            
            <h1 className="gradient-text" style={{
              fontSize: 'clamp(2.5rem, 5.5vw, 4rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              marginBottom: 'var(--space-md)',
            }}>
              Remove Bias From<br />Idea Evaluation
            </h1>
            
            <p style={{
              fontSize: '1.15rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              marginBottom: 'var(--space-xl)',
              maxWidth: '560px'
            }}>
              Score hackathon submissions with isolated multi-criteria rubrics, or analyze startup pitches through rigorous institutional evaluation frameworks. High-precision analysis tailored to remove subjectiveness.
            </p>

            <div className="flex gap-md" style={{ flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/hackathon')} className="btn btn-primary btn-lg">
                <Trophy size={18} />
                <span>Evaluate Hackathon</span>
              </button>
              <button onClick={() => navigate('/startup')} className="btn btn-secondary btn-lg">
                <Rocket size={18} />
                <span>Analyze Pitch</span>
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
              filter: 'blur(40px)',
              zIndex: 0,
              pointerEvents: 'none'
            }} />
            
            <div className="card card-elevated" style={{
              padding: 'var(--space-md)',
              background: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              boxShadow: 'var(--shadow-lg), var(--shadow-glow)',
              zIndex: 1,
              maxWidth: '460px',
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
                  boxShadow: '0 12px 32px rgba(0,0,0,0.5)'
                }}
              />
              <div style={{ 
                marginTop: 'var(--space-sm)', 
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                color: 'var(--text-accent)',
                fontWeight: 600
              }}>
                <Activity size={14} className="pulse" />
                <span>Evaluation engine active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Cards Header */}
        <div className="text-center" style={{ marginBottom: 'var(--space-xl)', marginTop: 'var(--space-3xl)' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: 'var(--space-xs)' }}>Select Evaluation Protocol</h2>
          <p className="text-sm text-muted">Choose the framework tailored to your idea structure</p>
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
            <div className="mode-card-icon">
              <Trophy size={22} />
            </div>
            <h2>Hackathon Evaluation</h2>
            <p>Decompose submitted projects into individual rubric criteria. Score submissions on a calibrated scale (1-10) with multi-weight scoring.</p>
            <ul className="mode-card-features">
              <li>5 default evaluation dimensions</li>
              <li>Custom criterion config & weights</li>
              <li>Per-criterion reasoning logs</li>
              <li>Auto-compiled sorted leaderboard</li>
            </ul>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: 'var(--text-accent)' }}>
              <span>Get Started</span>
              <ArrowRight size={16} />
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
            <div className="mode-card-icon">
              <Rocket size={22} />
            </div>
            <h2>Startup Pitch Analysis</h2>
            <p>Submit startup descriptions and pitch texts to run institutional metrics across multiple business analysis frameworks.</p>
            <ul className="mode-card-features">
              <li>RICE Score scoring engine</li>
              <li>TAM/SAM/SOM market sizing</li>
              <li>Porter&apos;s Five Forces competitive moat</li>
              <li>Risk Matrix severity & likelihood review</li>
            </ul>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: 'var(--text-accent)' }}>
              <span>Get Started</span>
              <ArrowRight size={16} />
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
          <h3 style={{ marginBottom: 'var(--space-xl)', color: 'var(--text-secondary)', letterSpacing: '0.08em', fontSize: '0.95rem', textTransform: 'uppercase', fontWeight: 700 }}>
            EVALUATION PROCESS WORKFLOW
          </h3>
          <div className="grid-3">
            {[
              { icon: <Cpu size={24} />, title: 'Input Source Data', desc: 'Paste the source hackathon problem description or startup pitch details.' },
              { icon: <Layers size={24} />, title: 'Dimension Splitting', desc: 'The engine distributes criteria across separate, parallel LLM evaluators.' },
              { icon: <ShieldCheck size={24} />, title: 'Verdict Synthesis', desc: 'Results compile into structured scorecards, weights, and recommendation paths.' },
            ].map((step, i) => (
              <div key={i} className="card" style={{ background: 'var(--bg-secondary)', padding: 'var(--space-xl)', textAlign: 'left' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-info-subtle)',
                  color: 'var(--text-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 'var(--space-md)'
                }}>
                  {step.icon}
                </div>
                <h4 style={{ fontSize: '1.05rem', marginBottom: 'var(--space-xs)', color: 'var(--text-primary)', fontWeight: 700 }}>{step.title}</h4>
                <p className="text-sm" style={{ color: 'var(--text-tertiary)', lineHeight: 1.6 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Floating animation keyframes */}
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
