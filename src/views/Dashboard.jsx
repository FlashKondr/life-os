import { Activity, ArrowUpRight, Flame, Sparkles, Target } from 'lucide-react';
import { Badge, Banner, Card, Delta, Progress, Segmented, Stat } from '../components/ui/Primitives';
import { BarChart, Heatmap, LineChart, RadarChart, Ring, Sparkline } from '../components/charts/Charts';
import { WINDOW_OPTIONS, formatMetricValue, scoreTone } from '../lib/analytics';
import { buildInsights } from '../lib/insights';
import { formatFullDay, plural, weekdayShort } from '../lib/date';
import { METRIC_PERIODS } from '../data/seed';

const firstLine = (title) => title.split('\n')[0];
const periodLabel = (period) => METRIC_PERIODS.find((p) => p.value === period)?.label ?? period;

export default function Dashboard({ summary, data, days, onDaysChange, actions, onSelectArea, todayIso }) {
  const insights = buildInsights(summary, data);
  const { checkin } = summary;

  const metricStats = summary.areas
    .flatMap((area) => area.metrics.map((stat) => ({ stat, area: area.area })))
    .sort((a, b) => a.stat.adherence - b.stat.adherence);

  const weekdayLoad = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((label) => {
    const points = summary.dailyActivity.filter((point) => weekdayShort(point.date) === label);
    const value = points.length ? points.reduce((acc, point) => acc + point.value, 0) / points.length : 0;
    return { label, value: Math.round(value * 10) / 10 };
  });

  return (
    <div className="view">
      <header className="row row-wrap">
        <div>
          <h1 className="h1">Аналітика життя</h1>
          <p className="sub">
            {formatFullDay(todayIso)} · вікно аналізу {plural(days, 'день', 'дні', 'днів')}
          </p>
        </div>
        <span className="spacer" />
        <Segmented options={WINDOW_OPTIONS} value={days} onChange={onDaysChange} />
      </header>

      {!summary.hasHistory && (
        <Banner
          tone="accent"
          icon={<Sparkles size={16} />}
          actions={
            <button type="button" className="btn btn-sm btn-primary" onClick={actions.fillDemoHistory}>
              Заповнити демо-історією
            </button>
          }
        >
          Структура життя вже є, а історії ще немає. Логуй день у «Трекері» — або залий демо-дані, щоб побачити, як
          виглядає аналітика через 45 днів.
        </Banner>
      )}

      <div className="grid grid-4">
        <Stat label="Індекс життя" value={summary.lifeScore} hint="Зважений бал усіх сфер, 0–100">
          <Progress value={summary.lifeScore} color={toneColor(scoreTone(summary.lifeScore))} />
        </Stat>
        <Stat
          label="Баланс сфер"
          value={summary.balance}
          hint={
            summary.weakest && summary.strongest
              ? `${firstLine(summary.strongest.area.title)} ↔ ${firstLine(summary.weakest.area.title)}`
              : '—'
          }
        >
          <Progress value={summary.balance} color={toneColor(scoreTone(summary.balance))} />
        </Stat>
        <Stat
          label="Прогрес цілей"
          value={`${summary.avgGoalProgress}%`}
          hint={`${summary.goalsByStatus.active ?? 0} в роботі · ${summary.goalsByStatus.done ?? 0} готово · ${
            summary.goalsTotal
          } всього`}
        >
          <Progress value={summary.avgGoalProgress} color="var(--accent)" />
        </Stat>
        <Stat
          label="Чек-іни підряд"
          value={checkin.streak}
          hint={`${checkin.filledDays} з ${days} днів заповнено · ${summary.entriesCount} записів метрик`}
        >
          <Progress value={(checkin.filledDays / days) * 100} color="var(--good)" />
        </Stat>
      </div>

      <div className="split">
        <Card title="Колесо життя" subtitle="Бал = прогрес цілей (45%) + ритм метрик (55%)">
          <div className="row" style={{ justifyContent: 'center' }}>
            <RadarChart
              axes={summary.areas.map((stat) => ({
                label: firstLine(stat.area.title),
                value: stat.score,
                color: stat.area.color,
              }))}
              size={360}
            />
          </div>
        </Card>

        <Card title="Сфери життя" subtitle="Клік — відкрити сферу на карті">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {summary.areas.map((stat) => (
              <button
                type="button"
                key={stat.area.id}
                className="area-row"
                onClick={() => onSelectArea(stat.area.id)}
              >
                <span className="dot" style={{ background: stat.area.color, width: 12, height: 12 }} />
                <span style={{ minWidth: 0 }}>
                  <div className="area-title">{firstLine(stat.area.title)}</div>
                  <div className="area-meta">
                    {stat.goals.length ? `${plural(stat.goals.length, 'ціль', 'цілі', 'цілей')}` : 'без цілей'} ·{' '}
                    {stat.metrics.length ? `${plural(stat.metrics.length, 'метрика', 'метрики', 'метрик')}` : 'без метрик'}
                  </div>
                </span>
                <span className="score-pill">
                  <span className="row" style={{ gap: 6 }}>
                    <Delta value={stat.trend * 100} unit="%" digits={0} />
                    <span className="score-value">{stat.score}</span>
                  </span>
                  <Progress value={stat.score} color={stat.area.color} />
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="Самопочуття"
        subtitle="Щоденний чек-ін: настрій, енергія, сон. Праворуч — середні за період і зміна до попередньої половини"
        actions={
          <div className="row" style={{ gap: 18 }}>
            <MiniStat label="Настрій" value={checkin.mood.value} delta={checkin.mood.delta} suffix="/10" />
            <MiniStat label="Енергія" value={checkin.energy.value} delta={checkin.energy.delta} suffix="/10" />
            <MiniStat label="Сон" value={checkin.sleep.value} delta={checkin.sleep.delta} suffix=" год" />
          </div>
        }
      >
        {checkin.filledDays ? (
          <LineChart
            yMax={10}
            series={[
              {
                key: 'mood',
                label: 'Настрій',
                color: '#EE29A8',
                points: checkin.series.map((point) => ({ date: point.date, value: point.mood })),
              },
              {
                key: 'energy',
                label: 'Енергія',
                color: '#2D9CF0',
                points: checkin.series.map((point) => ({ date: point.date, value: point.energy })),
              },
              {
                key: 'sleep',
                label: 'Сон (год)',
                color: '#43BE60',
                points: checkin.series.map((point) => ({ date: point.date, value: point.sleepHours })),
              },
            ]}
          />
        ) : (
          <p className="sub">Ще немає чек-інів у цьому вікні — заповни день у «Трекері».</p>
        )}
      </Card>

      <div className="split">
        <Card title="Активність логування" subtitle={`Записів за період: ${summary.entriesCount}`}>
          <Heatmap days={summary.dailyActivity} />
          <div className="sub" style={{ marginTop: 12 }}>
            Кожна клітинка — день, насиченість — кількість записів. Ряди — дні тижня (Пн вгорі).
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="h2" style={{ fontSize: 13, marginBottom: 6 }}>
              Середнє навантаження по днях тижня
            </div>
            <BarChart data={weekdayLoad} height={140} />
          </div>
        </Card>

        <Card title="Що кажуть дані" subtitle="Автоматичні спостереження за вибраний період">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {insights.map((insight) => (
              <div key={insight.title} className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
                <span
                  className="dot"
                  style={{ background: toneColor(insight.tone === 'accent' ? 'accent' : insight.tone), marginTop: 6 }}
                />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 620 }}>{insight.title}</div>
                  <div className="sub" style={{ marginTop: 2 }}>
                    {insight.text}
                  </div>
                </div>
              </div>
            ))}
            {!insights.length && <p className="sub">Все рівно: різких відхилень за період немає.</p>}
          </div>
        </Card>
      </div>

      <Card
        title="Ритм метрик"
        subtitle="Факт проти цілі за період — від найслабшої до найсильнішої"
        actions={<Badge tone="accent">{plural(metricStats.length, 'метрика', 'метрики', 'метрик')}</Badge>}
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Метрика</th>
                <th>Сфера</th>
                <th>Ціль</th>
                <th>Факт за період</th>
                <th>Ритм</th>
                <th>Стрік</th>
                <th>Тренд</th>
              </tr>
            </thead>
            <tbody>
              {metricStats.map(({ stat, area }) => (
                <tr key={stat.metric.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{stat.metric.title}</div>
                    <div className="sub">{formatMetricValue(stat.metric, stat.average)} у середньому за активний день</div>
                  </td>
                  <td>
                    <span className="row" style={{ gap: 6 }}>
                      <span className="dot" style={{ background: area.color }} />
                      {firstLine(area.title)}
                    </span>
                  </td>
                  <td className="mono-num">
                    {formatMetricValue(stat.metric, stat.metric.target)} {periodLabel(stat.metric.period)}
                  </td>
                  <td className="mono-num">{formatMetricValue(stat.metric, stat.total)}</td>
                  <td style={{ minWidth: 130 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="mono-num" style={{ fontSize: 12.5, width: 38 }}>
                        {Math.round(stat.adherence * 100)}%
                      </span>
                      <span style={{ flex: 1 }}>
                        <Progress value={stat.adherence * 100} color={toneColor(scoreTone(stat.adherence * 100))} />
                      </span>
                    </div>
                  </td>
                  <td>
                    {stat.streak > 0 ? (
                      <Badge tone={stat.streak >= 5 ? 'good' : 'neutral'}>
                        <Flame size={12} /> {stat.streak}
                      </Badge>
                    ) : (
                      <span className="sub">—</span>
                    )}
                  </td>
                  <td style={{ width: 130 }}>
                    <Sparkline points={stat.series} color={area.color} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-3">
        <Card title="Цілі за статусом">
          <div className="row" style={{ gap: 18, alignItems: 'center' }}>
            <Ring value={summary.avgGoalProgress} label={`${summary.avgGoalProgress}%`} caption="середній прогрес" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {[
                ['active', 'В роботі', 'var(--accent)'],
                ['idea', 'Ідеї', 'var(--muted)'],
                ['paused', 'На паузі', 'var(--warn)'],
                ['done', 'Готово', 'var(--good)'],
              ].map(([key, label, color]) => (
                <div key={key} className="row" style={{ gap: 8, fontSize: 13 }}>
                  <span className="dot" style={{ background: color }} />
                  {label}
                  <span className="spacer" />
                  <span className="mono-num" style={{ fontWeight: 600 }}>
                    {summary.goalsByStatus[key] ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Найсильніша сфера">
          {summary.strongest ? (
            <AreaHighlight stat={summary.strongest} icon={<ArrowUpRight size={15} />} />
          ) : (
            <p className="sub">Немає даних</p>
          )}
        </Card>

        <Card title="Потребує уваги">
          {summary.weakest ? (
            <AreaHighlight stat={summary.weakest} icon={<Target size={15} />} />
          ) : (
            <p className="sub">Немає даних</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function AreaHighlight({ stat, icon }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="row">
        <span className="dot" style={{ background: stat.area.color, width: 12, height: 12 }} />
        <span style={{ fontWeight: 650 }}>{firstLine(stat.area.title)}</span>
        <span className="spacer" />
        <Badge tone={scoreTone(stat.score)}>
          {icon} {stat.score}
        </Badge>
      </div>
      <Progress value={stat.score} color={stat.area.color} />
      <div className="sub">
        Цілі: {Math.round(stat.goalProgress)}% · ритм метрик: {Math.round(stat.adherence * 100)}%
      </div>
      {stat.weakestMetric && (
        <div className="row" style={{ gap: 6, fontSize: 12.5, color: 'var(--text-2)' }}>
          <Activity size={13} /> слабка ланка: {stat.weakestMetric.metric.title}
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, delta, suffix }) {
  return (
    <div style={{ textAlign: 'right' }}>
      <div className="stat-label" style={{ fontSize: 11 }}>
        {label}
      </div>
      <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
        <span className="mono-num" style={{ fontSize: 18, fontWeight: 700 }}>
          {value ? value.toFixed(1) : '—'}
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{value ? suffix : ''}</span>
        </span>
        <Delta value={delta} />
      </div>
    </div>
  );
}

function toneColor(tone) {
  if (tone === 'good') return 'var(--good)';
  if (tone === 'warn') return 'var(--warn)';
  if (tone === 'danger') return 'var(--danger)';
  return 'var(--accent)';
}
