import { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { Badge, Card, Field, Progress, Stat } from '../components/ui/Primitives';
import MetricEditor from '../components/MetricEditor';
import { formatMetricValue } from '../lib/analytics';
import { METRIC_PERIODS } from '../data/seed';
import { addDays, formatDay, formatFullDay, lastDays, plural } from '../lib/date';

const firstLine = (title) => title.split('\n')[0];
const periodLabel = (period) => METRIC_PERIODS.find((p) => p.value === period)?.label ?? period;
const SCALE = Array.from({ length: 10 }, (_, i) => i + 1);

export default function Tracker({ data, summary, actions, todayIso }) {
  const [date, setDate] = useState(todayIso);
  const [metricDraft, setMetricDraft] = useState(null);

  const checkin = data.checkins.find((item) => item.date === date);
  const entriesForDate = useMemo(
    () => new Map(data.entries.filter((entry) => entry.date === date).map((entry) => [entry.metricId, entry])),
    [data.entries, date],
  );

  const areas = summary.areas.filter((stat) => stat.metrics.length);
  const loggedCount = entriesForDate.size;
  const dueToday = data.metrics.filter((metric) => metric.period === 'day').length;
  const isFuture = date > todayIso;

  return (
    <div className="view">
      <header className="row row-wrap">
        <div>
          <h1 className="h1">Трекер дня</h1>
          <p className="sub">{formatFullDay(date)}</p>
        </div>
        <span className="spacer" />
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-icon" onClick={() => setDate(addDays(date, -1))} aria-label="Попередній день">
            <ChevronLeft size={16} />
          </button>
          <input
            className="input"
            type="date"
            max={todayIso}
            value={date}
            style={{ width: 160 }}
            onChange={(event) => event.target.value && setDate(event.target.value)}
          />
          <button
            type="button"
            className="btn btn-icon"
            disabled={date >= todayIso}
            onClick={() => setDate(addDays(date, 1))}
            aria-label="Наступний день"
          >
            <ChevronRight size={16} />
          </button>
          {date !== todayIso && (
            <button type="button" className="btn btn-sm" onClick={() => setDate(todayIso)}>
              Сьогодні
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-4">
        <Stat label="Записів за день" value={loggedCount} hint={`${dueToday} щоденних метрик у системі`}>
          <Progress value={dueToday ? (loggedCount / dueToday) * 100 : 0} color="var(--accent)" />
        </Stat>
        <Stat
          label="Чек-ін"
          value={checkin ? 'заповнено' : '—'}
          hint={checkin ? `настрій ${checkin.mood ?? '—'} · енергія ${checkin.energy ?? '—'}` : 'настрій, енергія, сон'}
        />
        <Stat label="Стрік чек-інів" value={summary.checkin.streak} hint="днів підряд" />
        <Stat
          label="Індекс життя"
          value={summary.lifeScore}
          hint={`оновлюється з кожним записом`}
        />
      </div>

      <Card title="Як пройшов день" subtitle="Настрій, енергія та сон — база для кореляцій">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <ScaleRow
            label="Настрій"
            value={checkin?.mood ?? null}
            onChange={(value) => actions.saveCheckin(date, { mood: value })}
          />
          <ScaleRow
            label="Енергія"
            value={checkin?.energy ?? null}
            onChange={(value) => actions.saveCheckin(date, { energy: value })}
          />
          <div className="grid grid-2">
            <Field label="Сон, годин">
              <input
                className="input"
                type="number"
                min="0"
                max="14"
                step="0.5"
                value={checkin?.sleepHours ?? ''}
                onChange={(event) =>
                  actions.saveCheckin(date, {
                    sleepHours: event.target.value === '' ? null : Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label="Нотатка дня">
              <input
                className="input"
                placeholder="Що визначило цей день?"
                value={checkin?.note ?? ''}
                onChange={(event) => actions.saveCheckin(date, { note: event.target.value })}
              />
            </Field>
          </div>
        </div>
      </Card>

      {isFuture && <p className="sub">Майбутні дні не логуються.</p>}

      <div className="grid grid-2">
        {areas.map((stat) => (
          <Card
            key={stat.area.id}
            title={firstLine(stat.area.title)}
            subtitle={`бал сфери ${stat.score}/100`}
            actions={
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMetricDraft({ metric: null, areaId: stat.area.id })}
              >
                <Plus size={14} /> Метрика
              </button>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stat.metrics.map((metricStat) => (
                <MetricLogger
                  key={metricStat.metric.id}
                  metric={metricStat.metric}
                  stat={metricStat}
                  color={stat.area.color}
                  value={entriesForDate.get(metricStat.metric.id)?.value ?? 0}
                  onSet={(value) => actions.setEntry(metricStat.metric.id, date, value)}
                  onBump={(delta) => actions.bumpEntry(metricStat.metric.id, date, delta)}
                  onEdit={() => setMetricDraft({ metric: metricStat.metric, areaId: stat.area.id })}
                />
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card title="Останні 14 днів" subtitle="Швидкий перехід до будь-якого дня">
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>День</th>
                <th>Настрій</th>
                <th>Енергія</th>
                <th>Сон</th>
                <th>Записів</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lastDays(14, todayIso)
                .slice()
                .reverse()
                .map((day) => {
                  const dayCheckin = data.checkins.find((item) => item.date === day);
                  const count = data.entries.filter((entry) => entry.date === day).length;
                  return (
                    <tr key={day} style={{ background: day === date ? 'var(--surface-2)' : undefined }}>
                      <td style={{ fontWeight: day === date ? 650 : 500 }}>{formatDay(day)}</td>
                      <td className="mono-num">{dayCheckin?.mood ?? '—'}</td>
                      <td className="mono-num">{dayCheckin?.energy ?? '—'}</td>
                      <td className="mono-num">{dayCheckin?.sleepHours ?? '—'}</td>
                      <td>
                        {count ? (
                          <Badge tone={count >= 3 ? 'good' : 'neutral'}>{plural(count, 'запис', 'записи', 'записів')}</Badge>
                        ) : (
                          <span className="sub">порожньо</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate(day)}>
                          <CalendarDays size={14} /> Відкрити
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>

      {metricDraft && (
        <MetricEditor
          metric={metricDraft.metric}
          areas={data.areas}
          goals={data.goals}
          defaultAreaId={metricDraft.areaId}
          onSave={(values) =>
            metricDraft.metric ? actions.updateMetric(metricDraft.metric.id, values) : actions.addMetric(values)
          }
          onDelete={metricDraft.metric ? () => actions.removeMetric(metricDraft.metric.id) : null}
          onClose={() => setMetricDraft(null)}
        />
      )}
    </div>
  );
}

function ScaleRow({ label, value, onChange }) {
  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="stat-label">{label}</span>
        <span className="spacer" />
        <span className="mono-num sub">{value ? `${value}/10` : 'не вказано'}</span>
      </div>
      <div className="scale-picker">
        {SCALE.map((point) => (
          <button
            key={point}
            type="button"
            data-active={value === point}
            onClick={() => onChange(value === point ? null : point)}
          >
            {point}
          </button>
        ))}
      </div>
    </div>
  );
}

function MetricLogger({ metric, stat, color, value, onSet, onBump, onEdit }) {
  const quickStep = metric.kind === 'minutes' ? 15 : metric.kind === 'money' ? 500 : 1;
  const done = metric.period === 'day' ? value >= metric.target : stat.periodProgress >= 1;

  return (
    <div className="metric-row">
      <div style={{ minWidth: 0 }}>
        <button
          type="button"
          className="metric-name"
          onClick={onEdit}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', textAlign: 'left' }}
        >
          {metric.title}
        </button>
        <div className="metric-sub">
          ціль {formatMetricValue(metric, metric.target)} {periodLabel(metric.period)}
          {metric.period !== 'day' && ` · за період ${formatMetricValue(metric, stat.periodTotal)}`}
        </div>
        <div style={{ marginTop: 7, maxWidth: 220 }}>
          <Progress
            value={metric.period === 'day' ? (metric.target ? (value / metric.target) * 100 : 0) : stat.periodProgress * 100}
            color={color}
          />
        </div>
      </div>

      {metric.kind === 'scale' ? (
        <div className="stepper">
          <input
            className="input"
            type="number"
            min="0"
            max="10"
            value={value || ''}
            onChange={(event) => onSet(event.target.value)}
          />
        </div>
      ) : (
        <div className="stepper">
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => onBump(-quickStep)}
            disabled={!value}
            aria-label="Менше"
          >
            <Minus size={15} />
          </button>
          <input
            className="input"
            type="number"
            min="0"
            step="any"
            value={value || ''}
            placeholder="0"
            onChange={(event) => onSet(event.target.value)}
          />
          <button type="button" className="btn btn-icon" onClick={() => onBump(quickStep)} aria-label="Більше">
            <Plus size={15} />
          </button>
          {done && (
            <span style={{ color: 'var(--good)', display: 'inline-flex' }} title="Ціль періоду виконана">
              <Check size={16} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
