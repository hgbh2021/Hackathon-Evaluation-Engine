export default function LoadingOverlay({ steps = [], message = 'Processing...' }) {
  return (
    <div className="card" style={{
      textAlign: 'center',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-primary)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }}>
      <div className="flex flex-col items-center gap-lg" style={{ padding: 'var(--space-2xl) var(--space-lg)' }}>
        {/* Glowing banana-themed spinner */}
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          border: '3px solid var(--border-secondary)',
          borderTopColor: 'var(--primary-400)',
          animation: 'spin 0.8s linear infinite',
          boxShadow: 'var(--shadow-glow-sm)',
        }} />

        <div>
          <h3 style={{ marginBottom: 'var(--space-xs)', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{message}</h3>
          <p className="text-sm text-muted" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
            Estimated time: 10–30 seconds
          </p>
        </div>

        {steps.length > 0 && (
          <div style={{
            width: '100%',
            maxWidth: '380px',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-xs)',
            textAlign: 'left',
            padding: 'var(--space-md)',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-secondary)',
          }}>
            {steps.map((step, i) => (
              <div key={i} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: '6px 0',
                color: step.status === 'done' ? 'var(--accent-400)' :
                       step.status === 'active' ? 'var(--primary-400)' : 'var(--text-tertiary)',
                fontSize: '0.8125rem',
                fontWeight: step.status === 'active' ? 600 : 400,
                transition: 'color 0.2s',
              }}>
                <span style={{ width: '20px', textAlign: 'center', flexShrink: 0 }}>
                  {step.status === 'done' ? '✓' : step.status === 'active' ? (
                    <span style={{
                      display: 'inline-block',
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      border: '2px solid var(--border-secondary)',
                      borderTopColor: 'var(--primary-400)',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                  ) : '○'}
                </span>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
