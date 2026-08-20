import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Field, Modal } from './ui/Primitives';
import { GOAL_STATUSES } from '../data/seed';

const firstLine = (title) => title.split('\n')[0];

export default function GoalEditor({ goal, areas, defaultAreaId, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(() => ({
    title: goal?.title ?? '',
    areaId: goal?.areaId ?? defaultAreaId ?? areas[0]?.id ?? '',
    status: goal?.status ?? 'active',
    progress: goal?.progress ?? 0,
    targetDate: goal?.targetDate ?? '',
    note: goal?.note ?? '',
  }));

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const canSave = form.title.trim() && form.areaId;

  const submit = (event) => {
    event.preventDefault();
    if (!canSave) return;
    onSave({
      ...form,
      title: form.title.trim(),
      progress: Number(form.progress),
      targetDate: form.targetDate || null,
    });
    onClose();
  };

  return (
    <Modal
      title={goal ? 'Ціль' : 'Нова ціль'}
      onClose={onClose}
      footer={
        <>
          {goal && onDelete && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (confirm(`Видалити ціль «${goal.title}»?`)) {
                  onDelete();
                  onClose();
                }
              }}
            >
              <Trash2 size={15} /> Видалити
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Скасувати
          </button>
          <button type="submit" form="goal-form" className="btn btn-primary" disabled={!canSave}>
            Зберегти
          </button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Ціль">
          <input
            className="input"
            autoFocus
            value={form.title}
            placeholder="Наприклад: Купити квартиру"
            onChange={(event) => set({ title: event.target.value })}
          />
        </Field>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <Field label="Сфера">
            <select className="select" value={form.areaId} onChange={(event) => set({ areaId: event.target.value })}>
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {firstLine(area.title)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Статус">
            <select className="select" value={form.status} onChange={(event) => set({ status: event.target.value })}>
              {GOAL_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={`Прогрес: ${form.progress}%`}>
          <input
            className="range"
            type="range"
            min="0"
            max="100"
            step="5"
            value={form.progress}
            onChange={(event) => set({ progress: Number(event.target.value) })}
          />
        </Field>

        <Field label="Дедлайн" hint="Порожньо — ціль без дати">
          <input
            className="input"
            type="date"
            value={form.targetDate ?? ''}
            onChange={(event) => set({ targetDate: event.target.value })}
          />
        </Field>

        <Field label="Наступний крок / нотатка">
          <textarea className="textarea" value={form.note} onChange={(event) => set({ note: event.target.value })} />
        </Field>
      </form>
    </Modal>
  );
}
