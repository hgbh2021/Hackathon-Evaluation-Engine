import { Sparkles, CheckCircle2, Loader2, Circle } from 'lucide-react';

export default function LoadingOverlay({ steps = [], message = 'Processing...' }) {
  return (
    <div className="card card-elevated" style={{
      textAlign: 'center',
      maxWidth: '520px',
      margin: '0 auto',
    }}>
      <div className="flex flex-col items-center gap-lg" style={{ padding: 'var(--space-xl) var(--space-md)' }}>
        {/* Pulsing Fable orb with inner rotating spinner */}
        <div style={{
          position: 'relative',
          width: '64px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: 'var(--gradient-primary)',
            filter: 'blur(16px)',
            opacity: 0.6,
            animation: 'pulseGlow 2s ease-in-out infinite',
          }} />
          <div style={{
            position: 'relative',
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: 'var(--bg-secondary)',
            border: '2px solid var(--border-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-accent)',
          }}>
            <Sparkles size={24} style={{ animation: 'spin 4s linear infinite' }} />
          </div>
        </div>

        <div>
          <h3 style={{ marginBottom: 'var(--space-xs)', color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 700 }}>
            {message}
          </h3>
          <p className="text-sm text-muted text-mono" style={{ fontSize: '0.78rem' }}>
            Multi-pass parallel LLM evaluation in progress...
          </p>
        </div>

        {steps.length > 0 && (
          <div style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            textAlign: 'left',
            padding: 'var(--space-md)',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-secondary)',
          }}>
            {steps.map((step, i) => (
              <div key={i} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: '6px var(--space-sm)',
                borderRadius: 'var(--radius-sm)',
                background: step.status === 'active' ? 'var(--bg-info-subtle)' : 'transparent',
                color: step.status === 'done' ? 'var(--accent-400)' :
                       step.status === 'active' ? 'var(--text-accent)' : 'var(--text-tertiary)',
                fontSize: '0.8125rem',
                fontWeight: step.status === 'active' ? 600 : 400,
                transition: 'all var(--duration-fast)',
              }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                  {step.status === 'done' ? (
                    <CheckCircle2 size={16} />
                  ) : step.status === 'active' ? (
                    <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Circle size={16} style={{ opacity: 0.4 }} />
                  )}
                </span>
                <span style={{ flex: 1 }}>{step.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
