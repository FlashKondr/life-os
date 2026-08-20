import { useMemo, useState } from 'react';
import { CalendarClock, Plus, Target } from 'lucide-react';
import { Badge, Card, Empty, Progress, Segmented } from '../components/ui/Primitives';
import GoalEditor from '../components/GoalEditor';
import { GOAL_STATUSES } from '../data/seed';
import { deadlineInfo, plural } from '../lib/date';

const firstLine = (title) => title.split('\n')[0];

const STATUS_TONE = { idea: 'neutral', active: 'accent', paused: 'warn', done: 'good' };

export default function Goals({ data, summary, actions }) {
  const [areaFilter, setAreaFilter] = useState('all');
  const [layout, setLayout] = useState('kanban');
  const [editor, setEditor] = useState(null);

  const areaById = useMemo(() => new Map(data.areas.map((area) => [area.id, area])), [data.areas]);
  const goals = useMemo(
    () => data.goals.filter((goal) => areaFilter === 'all' || goal.areaId === areaFilter),
    [data.goals, areaFilter],
  );

  const metricsByGoal = useMemo(() => {
    const map = new Map();
    data.metrics.forEach((metric) => {
      if (!metric.goalId) return;
      map.set(metric.goalId, [...(map.get(metric.goalId) ?? []), metric]);
    });
    return map;
  }, [data.metrics]);

  const statByGoalMetric = useMemo(() => {
    const map = new Map();
    summary.areas.forEach((areaStat) =>
      areaStat.metrics.forEach((metricStat) => map.set(metricStat.metric.id, metricStat)),
    );
    return map;
  }, [summary.areas]);

  const renderCard = (goal) => {
    const area = areaById.get(goal.areaId);
    const deadline = deadlineInfo(goal.targetDate);
    const linked = metricsByGoal.get(goal.id) ?? [];

    return (
      <article
        key={goal.id}
        className="goal-card"
        style={{ borderLeftColor: area?.color ?? 'var(--border)', cursor: 'pointer' }}
        onClick={() => setEditor({ goal })}
      >
        <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
          <span className="goal-title" style={{ flex: 1 }}>
            {goal.title}
          </span>
          <span className="mono-num" style={{ fontWeight: 700, fontSize: 13 }}>
            {goal.status === 'done' ? 100 : goal.progress}%
          </span>
        </div>

        <Progress value={goal.status === 'done' ? 100 : goal.progress} color={area?.color ?? 'var(--accent)'} />

        <div className="row row-wrap" style={{ gap: 6 }}>
          {area && (
            <Badge>
              <span className="dot" style={{ background: area.color, width: 7, height: 7 }} />
              {firstLine(area.title)}
            </Badge>
          )}
          {deadline && (
            <Badge tone={deadline.tone === 'muted' ? 'neutral' : deadline.tone}>
              <CalendarClock size={12} /> {deadline.label}
            </Badge>
          )}
          {linked.length > 0 && (
            <Badge tone="accent">
              {plural(linked.length, 'метрика', 'метрики', 'метрик')}
              {statByGoalMetric.get(linked[0].id)
                ? ` · ${Math.round(statByGoalMetric.get(linked[0].id).adherence * 100)}%`
                : ''}
            </Badge>
          )}
        </div>

        {goal.note && (
          <p className="sub" style={{ whiteSpace: 'pre-line' }}>
            {goal.note}
          </p>
        )}
      </article>
    );
  };

  return (
    <div className="view">
      <header className="row row-wrap">
        <div>
          <h1 className="h1">Цілі</h1>
          <p className="sub">
            {plural(data.goals.length, 'ціль', 'цілі', 'цілей')} у {plural(data.areas.length, 'сфері', 'сферах', 'сферах')} ·
            середній прогрес {summary.avgGoalProgress}%
          </p>
        </div>
        <span className="spacer" />
        <Segmented
          options={[
            { value: 'kanban', label: 'Канбан' },
            { value: 'list', label: 'Список' },
          ]}
          value={layout}
          onChange={setLayout}
        />
        <button type="button" className="btn btn-primary" onClick={() => setEditor({ goal: null })}>
          <Plus size={16} /> Ціль
        </button>
      </header>

      <div className="row row-wrap" style={{ gap: 6 }}>
        <button
          type="button"
          className={`btn btn-sm ${areaFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setAreaFilter('all')}
        >
          Усі сфери
        </button>
        {data.areas.map((area) => (
          <button
            key={area.id}
            type="button"
            className={`btn btn-sm ${areaFilter === area.id ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setAreaFilter(area.id)}
          >
            <span className="dot" style={{ background: area.color, width: 8, height: 8 }} />
            {firstLine(area.title)}
          </button>
        ))}
      </div>

      {!goals.length ? (
        <Card>
          <Empty
            icon={<Target size={26} color="var(--muted)" />}
            title="Тут ще немає цілей"
            hint="Додай ціль — вона одразу зʼявиться на карті життя."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setEditor({ goal: null })}>
                <Plus size={16} /> Нова ціль
              </button>
            }
          />
        </Card>
      ) : layout === 'kanban' ? (
        <div className="kanban">
          {GOAL_STATUSES.map((status) => {
            const columnGoals = goals.filter((goal) => goal.status === status.value);
            return (
              <div className="kanban-col" key={status.value}>
                <div className="kanban-col-head">
                  <Badge tone={STATUS_TONE[status.value]}>{status.label}</Badge>
                  <span className="spacer" />
                  <span className="mono-num">{columnGoals.length}</span>
                </div>
                {columnGoals.map(renderCard)}
                {!columnGoals.length && <p className="sub" style={{ padding: '4px 6px' }}>Порожньо</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-3">{goals.map(renderCard)}</div>
      )}

      {editor && (
        <GoalEditor
          goal={editor.goal}
          areas={data.areas}
          defaultAreaId={areaFilter === 'all' ? undefined : areaFilter}
          onSave={(values) => (editor.goal ? actions.updateGoal(editor.goal.id, values) : actions.addGoal(values))}
          onDelete={editor.goal ? () => actions.removeGoal(editor.goal.id) : null}
          onClose={() => setEditor(null)}
        />
      )}
    </div>
  );
}
