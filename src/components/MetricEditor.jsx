import { useState } from 'react';
import { Field, Modal } from './ui/Primitives';
import { METRIC_KINDS, METRIC_PERIODS } from '../data/seed';

const DEFAULT_UNITS = { count: 'разів', minutes: 'хв', hours: 'год', money: '₴', scale: 'бал' };
const firstLine = (title) => title.split('\n')[0];

/** Створення та редагування метрики — того, що система буде рахувати. */
export default function MetricEditor({ metric, areas, goals, defaultAreaId, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(() => ({
    title: metric?.title ?? '',
    areaId: metric?.areaId ?? defaultAreaId ?? areas[0]?.id ?? '',
    goalId: metric?.goalId ?? '',
    kind: metric?.kind ?? 'count',
    period: metric?.period ?? 'day',
    target: metric?.target ?? 1,
    unit: metric?.unit ?? DEFAULT_UNITS.count,
  }));

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const areaGoals = goals.filter((goal) => goal.areaId === form.areaId);
  const canSave = form.title.trim() && form.areaId;

  const submit = (event) => {
    event.preventDefault();
    if (!canSave) return;
    onSave({
      ...form,
      title: form.title.trim(),
      goalId: form.goalId || null,
      target: Number(form.target) || 0,
    });
    onClose();
  };

  return (
    <Modal
      title={metric ? 'Метрика' : 'Нова метрика'}
      onClose={onClose}
      footer={
        <>
          {metric && onDelete && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              Видалити
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Скасувати
          </button>
          <button type="submit" form="metric-form" className="btn btn-primary" disabled={!canSave}>
            Зберегти
          </button>
        </>
      }
    >
      <form id="metric-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Що міряємо">
          <input
            className="input"
            value={form.title}
            autoFocus
            placeholder="Наприклад: Англійська"
            onChange={(event) => set({ title: event.target.value })}
          />
        </Field>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <Field label="Сфера">
            <select
              className="select"
              value={form.areaId}
              onChange={(event) => set({ areaId: event.target.value, goalId: '' })}
            >
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {firstLine(area.title)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Ціль (необовʼязково)">
            <select className="select" value={form.goalId} onChange={(event) => set({ goalId: event.target.value })}>
              <option value="">— без привʼязки —</option>
              {areaGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <Field label="Тип">
            <select
              className="select"
              value={form.kind}
              onChange={(event) => set({ kind: event.target.value, unit: DEFAULT_UNITS[event.target.value] })}
            >
              {METRIC_KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Одиниця">
            <input className="input" value={form.unit} onChange={(event) => set({ unit: event.target.value })} />
          </Field>
        </div>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <Field label="Ціль (норма)">
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={form.target}
              onChange={(event) => set({ target: event.target.value })}
            />
          </Field>

          <Field label="Період">
            <select className="select" value={form.period} onChange={(event) => set({ period: event.target.value })}>
              {METRIC_PERIODS.map((period) => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
