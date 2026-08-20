import { useRef, useState } from 'react';
import { AlertTriangle, Database, Download, FileSpreadsheet, Plus, RefreshCw, Upload } from 'lucide-react';
import { Badge, Banner, Card, Stat } from '../components/ui/Primitives';
import MetricEditor from '../components/MetricEditor';
import { METRIC_KINDS, METRIC_PERIODS } from '../data/seed';
import { formatDay, plural } from '../lib/date';

const firstLine = (title) => title.split('\n')[0];
const periodLabel = (period) => METRIC_PERIODS.find((p) => p.value === period)?.label ?? period;
const kindLabel = (kind) => METRIC_KINDS.find((k) => k.value === kind)?.label ?? kind;

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(','), ...rows.map((row) => headers.map((header) => escape(row[header])).join(','))].join('\n');
}

export default function DataVault({ data, actions, storageMode, storageLabel, userEmail }) {
  const [metricDraft, setMetricDraft] = useState(null);
  const [message, setMessage] = useState(null);
  const fileInput = useRef(null);

  const areaById = new Map(data.areas.map((area) => [area.id, area]));
  const goalById = new Map(data.goals.map((goal) => [goal.id, goal]));
  const metricById = new Map(data.metrics.map((metric) => [metric.id, metric]));

  const dates = [...data.entries.map((e) => e.date), ...data.checkins.map((c) => c.date)].sort();
  const firstDate = dates[0];

  const exportJson = () => {
    download(`lifeos-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(actions.exportData(), null, 2), 'application/json');
  };

  const exportCsv = () => {
    const rows = data.entries
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((entry) => {
        const metric = metricById.get(entry.metricId);
        const area = metric ? areaById.get(metric.areaId) : null;
        return {
          date: entry.date,
          area: area ? firstLine(area.title) : '',
          metric: metric?.title ?? '',
          value: entry.value,
          unit: metric?.unit ?? '',
          period: metric?.period ?? '',
          target: metric?.target ?? '',
          goal: metric?.goalId ? goalById.get(metric.goalId)?.title ?? '' : '',
          note: entry.note ?? '',
        };
      });
    download(`lifeos-entries-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  };

  const exportCheckinsCsv = () => {
    const rows = data.checkins
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((checkin) => ({
        date: checkin.date,
        mood: checkin.mood ?? '',
        energy: checkin.energy ?? '',
        sleep_hours: checkin.sleepHours ?? '',
        note: checkin.note ?? '',
      }));
    download(`lifeos-checkins-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  };

  const importJson = async (file) => {
    try {
      const text = await file.text();
      if (!confirm('Імпорт замінить усі поточні дані. Продовжити?')) return;
      await actions.importData(text);
      setMessage({ tone: 'accent', text: 'Дані імпортовано.' });
    } catch (error) {
      setMessage({ tone: 'danger', text: `Не вдалося імпортувати: ${error.message}` });
    }
  };

  return (
    <div className="view">
      <header>
        <h1 className="h1">Дані</h1>
        <p className="sub">Сховище, метрики та експорт — усе, що робить систему твоєю власністю</p>
      </header>

      {message && <Banner tone={message.tone}>{message.text}</Banner>}

      <div className="grid grid-4">
        <Stat label="Сфери" value={data.areas.length} hint="верхній рівень мапи" />
        <Stat label="Цілі" value={data.goals.length} hint={`${data.goals.filter((g) => g.status === 'done').length} завершено`} />
        <Stat label="Метрики" value={data.metrics.length} hint="що система рахує" />
        <Stat
          label="Записів історії"
          value={data.entries.length + data.checkins.length}
          hint={firstDate ? `з ${formatDay(firstDate)}` : 'історія ще не почалась'}
        />
      </div>

      <Card
        title="Сховище"
        subtitle={storageLabel}
        actions={<Badge tone={storageMode === 'supabase' ? 'good' : 'warn'}>
          <Database size={12} /> {storageMode === 'supabase' ? 'Supabase' : 'Локально'}
        </Badge>}
      >
        {storageMode === 'supabase' ? (
          <p className="sub">
            Дані синхронізуються з Supabase для {userEmail}. Таблиці описані в <code>supabase/schema.sql</code> — виконай
            цей файл у SQL-редакторі проєкту, якщо ще не створював їх.
          </p>
        ) : (
          <p className="sub">
            Локальний режим: усе живе в цьому браузері. Щоб синхронізувати між пристроями, додай{' '}
            <code>VITE_SUPABASE_URL</code> та <code>VITE_SUPABASE_ANON_KEY</code> у <code>.env</code>, застосуй{' '}
            <code>supabase/schema.sql</code> і увійди в акаунт.
          </p>
        )}
      </Card>

      <Card title="Експорт та імпорт" subtitle="JSON — повна копія системи, CSV — для таблиць і зовнішньої аналітики">
        <div className="row row-wrap">
          <button type="button" className="btn" onClick={exportJson}>
            <Download size={15} /> JSON (усе)
          </button>
          <button type="button" className="btn" onClick={exportCsv} disabled={!data.entries.length}>
            <FileSpreadsheet size={15} /> CSV: записи метрик
          </button>
          <button type="button" className="btn" onClick={exportCheckinsCsv} disabled={!data.checkins.length}>
            <FileSpreadsheet size={15} /> CSV: чек-іни
          </button>
          <span className="spacer" />
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            <Upload size={15} /> Імпорт JSON
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importJson(file);
              event.target.value = '';
            }}
          />
        </div>
      </Card>

      <Card
        title="Метрики"
        subtitle="Кожна метрика — окрема часова серія, на якій будується аналітика"
        actions={
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setMetricDraft({ metric: null })}>
            <Plus size={14} /> Метрика
          </button>
        }
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Назва</th>
                <th>Сфера</th>
                <th>Ціль</th>
                <th>Тип</th>
                <th>Норма</th>
                <th>Записів</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.metrics.map((metric) => {
                const area = areaById.get(metric.areaId);
                const count = data.entries.filter((entry) => entry.metricId === metric.id).length;
                return (
                  <tr key={metric.id}>
                    <td style={{ fontWeight: 600 }}>{metric.title}</td>
                    <td>
                      <span className="row" style={{ gap: 6 }}>
                        <span className="dot" style={{ background: area?.color ?? 'var(--border)' }} />
                        {area ? firstLine(area.title) : '—'}
                      </span>
                    </td>
                    <td className="sub">{metric.goalId ? goalById.get(metric.goalId)?.title ?? '—' : '—'}</td>
                    <td className="sub">{kindLabel(metric.kind)}</td>
                    <td className="mono-num">
                      {metric.target} {metric.unit} {periodLabel(metric.period)}
                    </td>
                    <td className="mono-num">{count}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMetricDraft({ metric })}>
                        Змінити
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Обслуговування" subtitle="Демо-дані та скидання">
        <div className="row row-wrap">
          <button
            type="button"
            className="btn"
            disabled={data.entries.length > 0 || data.checkins.length > 0}
            onClick={actions.fillDemoHistory}
          >
            <RefreshCw size={15} /> Заповнити демо-історією (45 днів)
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={!data.entries.length && !data.checkins.length}
            onClick={() => {
              if (confirm(`Видалити всю історію (${plural(data.entries.length + data.checkins.length, 'запис', 'записи', 'записів')})? Структура сфер і цілей залишиться.`)) {
                actions.clearHistory();
              }
            }}
          >
            <AlertTriangle size={15} /> Очистити історію
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirm('Скинути всю систему до початкової мапи «Що я хочу?»? Історія буде видалена.')) {
                actions.resetToBlueprint();
              }
            }}
          >
            <AlertTriangle size={15} /> Скинути до мапи
          </button>
        </div>
      </Card>

      {metricDraft && (
        <MetricEditor
          metric={metricDraft.metric}
          areas={data.areas}
          goals={data.goals}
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
