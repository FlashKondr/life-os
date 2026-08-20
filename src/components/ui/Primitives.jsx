import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Card({ title, subtitle, actions, children, style, className = '' }) {
  return (
    <section className={`card ${className}`} style={style}>
      {(title || actions) && (
        <header className="card-head">
          {title && (
            <div>
              <h2 className="h2">{title}</h2>
              {subtitle && <p className="sub">{subtitle}</p>}
            </div>
          )}
          {actions && <div className="card-head-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          data-active={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Badge({ tone = 'neutral', children, style }) {
  const map = { good: 'badge-good', warn: 'badge-warn', danger: 'badge-danger', accent: 'badge-accent' };
  return <span className={`badge ${map[tone] ?? ''}`} style={style}>{children}</span>;
}

export function Progress({ value, color = 'var(--accent)' }) {
  return (
    <div className="progress">
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function Delta({ value, unit = '', digits = 1 }) {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return <span className="delta delta-flat">без змін</span>;
  const tone = rounded > 0 ? 'delta-up' : 'delta-down';
  return (
    <span className={`delta ${tone}`}>
      {rounded > 0 ? '↑' : '↓'} {Math.abs(rounded)}
      {unit}
    </span>
  );
}

export function Stat({ label, value, hint, children }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
      {children}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <span className="sub">{hint}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="row">
          <h3 className="modal-title">{title}</h3>
          <span className="spacer" />
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Закрити">
            <X size={16} />
          </button>
        </div>
        {children}
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, hint, action }) {
  return (
    <div className="empty">
      {icon}
      <div>
        <div style={{ fontWeight: 600, color: 'var(--text)' }}>{title}</div>
        {hint && <div className="sub" style={{ marginTop: 4 }}>{hint}</div>}
      </div>
      {action}
    </div>
  );
}

export function Banner({ tone = 'accent', icon, children, actions }) {
  return (
    <div className={`banner banner-${tone}`}>
      {icon}
      <span>{children}</span>
      {actions && (
        <>
          <span className="spacer" />
          {actions}
        </>
      )}
    </div>
  );
}
