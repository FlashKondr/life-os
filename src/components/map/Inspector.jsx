import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Badge, Field, Progress } from '../ui/Primitives';
import MetricEditor from '../MetricEditor';
import { PALETTE } from '../../lib/color';
import { GOAL_STATUSES, METRIC_PERIODS } from '../../data/seed';
import { formatMetricValue, scoreTone } from '../../lib/analytics';
import { deadlineInfo } from '../../lib/date';

const firstLine = (title) => title.split('\n')[0];
const periodLabel = (period) => METRIC_PERIODS.find((p) => p.value === period)?.label ?? period;

export default function Inspector({ selection, data, summary, actions, onClose, onSelect }) {
  const [metricDraft, setMetricDraft] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');

  const area =
    selection.kind === 'area'
      ? data.areas.find((item) => item.id === selection.id)
      : data.areas.find((item) => item.id === data.goals.find((goal) => goal.id === selection.id)?.areaId);
  const goal = selection.kind === 'goal' ? data.goals.find((item) => item.id === selection.id) : null;
  const stat = summary.areas.find((item) => item.area.id === area?.id);

  if (!area) return null;

  const areaGoals = data.goals.filter((item) => item.areaId === area.id);
  const metrics = data.metrics.filter((item) =>
    goal ? item.goalId === goal.id : item.areaId === area.id,
  );

  return (
    <aside className="inspector">
      <div className="inspector-head">
        <span className="dot" style={{ background: area.color, width: 14, height: 14, marginTop: 4 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="h2">{goal ? goal.title : firstLine(area.title)}</div>
          <div className="sub">{goal ? firstLine(area.title) : 'Сфера життя'}</div>
        </div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Закрити">
          <X size={16} />
        </button>
      </div>

      {goal ? (
        <GoalForm goal={goal} areas={data.areas} actions={actions} onClose={onClose} />
      ) : (
        <AreaForm area={area} stat={stat} actions={actions} />
      )}

      {!goal && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="row">
            <span className="stat-label">Цілі</span>
            <span className="spacer" />
            <span className="sub">{areaGoals.length}</span>
          </div>
          {areaGoals.map((item) => (
            <button
              key={item.id}
              type="button"
              className="area-row"
              style={{ padding: '8px 10px' }}
              onClick={() => onSelect({ kind: 'goal', id: item.id })}
            >
              <span style={{ flex: 1, minWidth: 0 }}>
                <div className="area-title" style={{ fontSize: 13 }}>
                  {item.title}
                </div>
                <div style={{ marginTop: 5 }}>
                  <Progress value={item.status === 'done' ? 100 : item.progress} color={area.color} />
                </div>
              </span>
              <span className="sub mono-num">{item.status === 'done' ? 100 : item.progress}%</span>
            </button>
          ))}
          <form
            className="row"
            style={{ gap: 6 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (!goalTitle.trim()) return;
              const created = actions.addGoal({ areaId: area.id, title: goalTitle.trim(), status: 'active' });
              setGoalTitle('');
              onSelect({ kind: 'goal', id: created.id });
            }}
          >
            <input
              className="input"
              placeholder="Нова ціль…"
              value={goalTitle}
              onChange={(event) => setGoalTitle(event.target.value)}
            />
            <button type="submit" className="btn btn-icon" aria-label="Додати ціль">
              <Plus size={16} />
            </button>
          </form>
        </section>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row">
          <span className="stat-label">Метрики</span>
          <span className="spacer" />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMetricDraft({ metric: null })}
          >
            <Plus size={14} /> Додати
          </button>
        </div>

        {metrics.map((metric) => {
          const metricStat = stat?.metrics.find((item) => item.metric.id === metric.id);
          return (
            <button
              key={metric.id}
              type="button"
              className="area-row"
              style={{ padding: '8px 10px' }}
              onClick={() => setMetricDraft({ metric })}
            >
              <span style={{ flex: 1, minWidth: 0 }}>
                <div className="area-title" style={{ fontSize: 13 }}>
                  {metric.title}
                </div>
                <div className="area-meta">
                  {formatMetricValue(metric, metric.target)} {periodLabel(metric.period)}
                  {metricStat ? ` · ритм ${Math.round(metricStat.adherence * 100)}%` : ''}
                </div>
              </span>
            </button>
          );
        })}
        {!metrics.length && (
          <p className="sub">
            {goal ? 'До цієї цілі не привʼязано метрик.' : 'Без метрик сфера не потрапляє в аналітику ритму.'}
          </p>
        )}
      </section>

      {!goal && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            if (confirm(`Видалити сферу «${firstLine(area.title)}» разом з цілями та метриками?`)) {
              actions.removeArea(area.id);
              onClose();
            }
          }}
        >
          <Trash2 size={15} /> Видалити сферу
        </button>
      )}

      {metricDraft && (
        <MetricEditor
          metric={metricDraft.metric}
          areas={data.areas}
          goals={data.goals}
          defaultAreaId={area.id}
          onSave={(values) =>
            metricDraft.metric
              ? actions.updateMetric(metricDraft.metric.id, values)
              : actions.addMetric({ ...values, goalId: values.goalId || goal?.id || null })
          }
          onDelete={metricDraft.metric ? () => actions.removeMetric(metricDraft.metric.id) : null}
          onClose={() => setMetricDraft(null)}
        />
      )}
    </aside>
  );
}

function AreaForm({ area, stat, actions }) {
  return (
    <>
      {stat && (
        <div className="row" style={{ gap: 10 }}>
          <Badge tone={scoreTone(stat.score)}>бал {stat.score}/100</Badge>
          <span className="sub">
            цілі {Math.round(stat.goalProgress)}% · ритм {Math.round(stat.adherence * 100)}%
          </span>
        </div>
      )}

      <Field label="Назва (новий рядок = перенос на карті)">
        <textarea
          className="textarea"
          style={{ minHeight: 62 }}
          value={area.title}
          onChange={(event) => actions.updateArea(area.id, { title: event.target.value })}
        />
      </Field>

      <Field label="Колір">
        <div className="color-swatches">
          {PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              style={{ background: color }}
              data-active={color.toLowerCase() === area.color.toLowerCase()}
              onClick={() => actions.updateArea(area.id, { color })}
              aria-label={color}
            />
          ))}
        </div>
      </Field>

      <Field label={`Вага у балансі: ${Number(area.weight ?? 1).toFixed(1)}`} hint="Наскільки сфера важлива для індексу життя">
        <input
          className="range"
          type="range"
          min="0.5"
          max="1.5"
          step="0.1"
          value={area.weight ?? 1}
          onChange={(event) => actions.updateArea(area.id, { weight: Number(event.target.value) })}
        />
      </Field>

      <Field label={`Розмір бульбашки: ${area.size}px`}>
        <input
          className="range"
          type="range"
          min="140"
          max="260"
          step="5"
          value={area.size}
          onChange={(event) => actions.updateArea(area.id, { size: Number(event.target.value) })}
        />
      </Field>
    </>
  );
}

function GoalForm({ goal, areas, actions, onClose }) {
  const deadline = deadlineInfo(goal.targetDate);
  return (
    <>
      <Field label="Назва">
        <input
          className="input"
          value={goal.title}
          onChange={(event) => actions.updateGoal(goal.id, { title: event.target.value })}
        />
      </Field>

      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Статус">
          <select
            className="select"
            value={goal.status}
            onChange={(event) => actions.updateGoal(goal.id, { status: event.target.value })}
          >
            {GOAL_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Сфера">
          <select
            className="select"
            value={goal.areaId}
            onChange={(event) => actions.updateGoal(goal.id, { areaId: event.target.value })}
          >
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {firstLine(area.title)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label={`Прогрес: ${goal.progress}%`}>
        <input
          className="range"
          type="range"
          min="0"
          max="100"
          step="5"
          value={goal.progress}
          onChange={(event) => actions.updateGoal(goal.id, { progress: Number(event.target.value) })}
        />
      </Field>

      <Field label="Дедлайн" hint={deadline?.label}>
        <input
          className="input"
          type="date"
          value={goal.targetDate ?? ''}
          onChange={(event) => actions.updateGoal(goal.id, { targetDate: event.target.value || null })}
        />
      </Field>

      <Field label="Нотатка">
        <textarea
          className="textarea"
          value={goal.note ?? ''}
          placeholder="Наступний крок, умови, деталі…"
          onChange={(event) => actions.updateGoal(goal.id, { note: event.target.value })}
        />
      </Field>

      <button
        type="button"
        className="btn btn-danger"
        onClick={() => {
          if (confirm(`Видалити ціль «${goal.title}»?`)) {
            actions.removeGoal(goal.id);
            onClose();
          }
        }}
      >
        <Trash2 size={15} /> Видалити ціль
      </button>
    </>
  );
}
