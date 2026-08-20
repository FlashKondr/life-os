import { useMemo, useState } from 'react';
import { formatDay, weekdayShort } from '../../lib/date';

const AXIS = 'var(--border)';
const LABEL = 'var(--muted)';

/** Колесо життя: бал кожної сфери 0–100 на своїй осі. */
export function RadarChart({ axes, size = 340 }) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 58;
  const step = (Math.PI * 2) / Math.max(1, axes.length);

  const pointAt = (index, ratio) => {
    const angle = -Math.PI / 2 + step * index;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };

  const polygon = axes.map((axis, i) => pointAt(i, Math.max(0.04, axis.value / 100)).join(',')).join(' ');

  return (
    <svg className="chart-svg" viewBox={`0 0 ${size} ${size}`} style={{ maxHeight: size }}>
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <circle key={ratio} cx={cx} cy={cy} r={radius * ratio} fill="none" stroke={AXIS} strokeDasharray="3 4" />
      ))}
      {axes.map((axis, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={axis.label} x1={cx} y1={cy} x2={x} y2={y} stroke={AXIS} />;
      })}

      <polygon points={polygon} fill="rgba(45,156,240,0.14)" stroke="var(--accent)" strokeWidth="2" />

      {axes.map((axis, i) => {
        const [x, y] = pointAt(i, Math.max(0.04, axis.value / 100));
        const [lx, ly] = pointAt(i, 1.2);
        const anchor = lx > cx + 6 ? 'start' : lx < cx - 6 ? 'end' : 'middle';
        return (
          <g key={axis.label}>
            <circle cx={x} cy={y} r="5" fill={axis.color} stroke="#fff" strokeWidth="2" />
            <text x={lx} y={ly} textAnchor={anchor} fontSize="11.5" fontWeight="600" fill="var(--text-2)">
              {axis.label}
            </text>
            <text x={lx} y={ly + 13} textAnchor={anchor} fontSize="11" fill={LABEL}>
              {axis.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Лінійний графік для трендів самопочуття/активності. */
export function LineChart({ series, height = 200, yMin = 0, yMax, formatValue = (v) => v, showDots = false }) {
  const [hover, setHover] = useState(null);
  const width = 640;
  const pad = { top: 12, right: 12, bottom: 24, left: 30 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const length = Math.max(...series.map((s) => s.points.length), 1);
  const maxValue = yMax ?? Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.value ?? 0)));

  const x = (i) => pad.left + (length === 1 ? innerW / 2 : (i / (length - 1)) * innerW);
  const y = (value) => pad.top + innerH - ((value - yMin) / Math.max(1e-6, maxValue - yMin)) * innerH;

  const ticks = [yMin, (yMin + maxValue) / 2, maxValue];
  const dates = series[0]?.points.map((p) => p.date) ?? [];
  const xLabels = [0, Math.floor(length / 2), length - 1];

  return (
    <div>
      <svg
        className="chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        onMouseLeave={() => setHover(null)}
        style={{ maxHeight: height + 10 }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke={AXIS} />
            <text x={pad.left - 6} y={y(tick) + 3.5} textAnchor="end" fontSize="10" fill={LABEL}>
              {Math.round(tick * 10) / 10}
            </text>
          </g>
        ))}

        {series.map((s) => {
          const path = s.points
            .map((point, i) => (point.value === null ? null : `${x(i)},${y(point.value)}`))
            .filter(Boolean);
          return (
            <g key={s.key}>
              <polyline
                points={path.join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {(showDots || length <= 14) &&
                s.points.map((point, i) =>
                  point.value === null ? null : (
                    <circle key={point.date} cx={x(i)} cy={y(point.value)} r="3" fill={s.color} />
                  ),
                )}
              {hover !== null && s.points[hover]?.value !== null && s.points[hover] !== undefined && (
                <circle cx={x(hover)} cy={y(s.points[hover].value)} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />
              )}
            </g>
          );
        })}

        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--border-strong)" />
        )}

        {xLabels.map((index) =>
          dates[index] ? (
            <text
              key={index}
              x={x(index)}
              y={height - 6}
              textAnchor={index === 0 ? 'start' : index === length - 1 ? 'end' : 'middle'}
              fontSize="10"
              fill={LABEL}
            >
              {formatDay(dates[index])}
            </text>
          ) : null,
        )}

        {dates.map((date, i) => (
          <rect
            key={date}
            x={x(i) - innerW / length / 2}
            y={pad.top}
            width={innerW / length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>

      <div className="row row-wrap" style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <div className="chart-legend">
          {series.map((s) => (
            <span className="key" key={s.key}>
              <span className="dot" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
        {hover !== null && dates[hover] && (
          <div className="sub">
            {formatDay(dates[hover])}:{' '}
            {series
              .map((s) => `${s.label} ${s.points[hover]?.value === null ? '—' : formatValue(s.points[hover]?.value)}`)
              .join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
}

/** Стовпчики: тижневий/денний обсяг проти цілі. */
export function BarChart({ data, height = 180, target = null, color = 'var(--accent)', formatValue = (v) => v }) {
  const width = 640;
  const pad = { top: 12, right: 8, bottom: 22, left: 8 };
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(1, target ?? 0, ...data.map((d) => d.value));
  const slot = (width - pad.left - pad.right) / Math.max(1, data.length);
  const barW = Math.max(3, Math.min(28, slot - 4));

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} style={{ maxHeight: height + 10 }}>
      {target ? (
        <g>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH - (target / max) * innerH}
            y2={pad.top + innerH - (target / max) * innerH}
            stroke="var(--good)"
            strokeDasharray="4 4"
          />
          <text x={width - pad.right} y={pad.top + innerH - (target / max) * innerH - 5} textAnchor="end" fontSize="10" fill="var(--good)">
            ціль {formatValue(target)}
          </text>
        </g>
      ) : null}

      {data.map((item, i) => {
        const h = (item.value / max) * innerH;
        const x = pad.left + slot * i + (slot - barW) / 2;
        return (
          <g key={item.label ?? i}>
            <title>{`${item.label}: ${formatValue(item.value)}`}</title>
            <rect
              x={x}
              y={pad.top + innerH - h}
              width={barW}
              height={Math.max(item.value > 0 ? 2 : 0, h)}
              rx={Math.min(5, barW / 2)}
              fill={item.color ?? color}
              opacity={item.dim ? 0.4 : 1}
            />
            {data.length <= 16 && (
              <text x={x + barW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill={LABEL}>
                {item.label}
              </text>
            )}
          </g>
        );
      })}
      <line x1={pad.left} x2={width - pad.right} y1={pad.top + innerH} y2={pad.top + innerH} stroke={AXIS} />
    </svg>
  );
}

export function Sparkline({ points, color = 'var(--accent)', height = 34 }) {
  const width = 120;
  const max = Math.max(1, ...points.map((p) => p.value));
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const path = points.map((point, i) => `${i * step},${height - (point.value / max) * (height - 4) - 2}`).join(' ');

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} style={{ width, height }}>
      <polyline points={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Ring({ value, size = 108, stroke = 10, color = 'var(--accent)', label, caption }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, value)) / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${filled} ${circumference - filled}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          lineHeight: 1.15,
        }}
      >
        <div>
          <div style={{ fontSize: size * 0.26, fontWeight: 700, letterSpacing: '-0.03em' }}>{label ?? value}</div>
          {caption && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{caption}</div>}
        </div>
      </div>
    </div>
  );
}

/** Календар активності: скільки записів у кожен день. */
export function Heatmap({ days }) {
  const max = useMemo(() => Math.max(1, ...days.map((d) => d.value)), [days]);
  const leadingBlanks = useMemo(() => {
    if (!days.length) return 0;
    const index = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].indexOf(weekdayShort(days[0].date));
    return index < 0 ? 0 : index;
  }, [days]);

  const shade = (value) => {
    if (!value) return 'var(--surface-3)';
    const ratio = 0.25 + (value / max) * 0.75;
    return `rgba(45, 156, 240, ${ratio.toFixed(2)})`;
  };

  return (
    <div className="heat-grid">
      {Array.from({ length: leadingBlanks }, (_, i) => (
        <div key={`blank-${i}`} className="heat-cell" style={{ background: 'transparent' }} />
      ))}
      {days.map((day) => (
        <div
          key={day.date}
          className="heat-cell"
          style={{ background: shade(day.value) }}
          title={`${formatDay(day.date)}: ${day.value} записів`}
        />
      ))}
    </div>
  );
}
