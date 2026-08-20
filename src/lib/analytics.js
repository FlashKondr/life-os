import { addDays, fromISO, lastDays, startOfMonth, startOfWeek, today } from './date';

export const PERIOD_DAYS = { day: 1, week: 7, month: 30 };

export const WINDOW_OPTIONS = [
  { value: 7, label: '7 днів' },
  { value: 28, label: '28 днів' },
  { value: 90, label: '90 днів' },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const sum = (list) => list.reduce((acc, n) => acc + n, 0);
const avg = (list) => (list.length ? sum(list) / list.length : 0);

function entriesByDate(entries) {
  const map = new Map();
  entries.forEach((entry) => {
    map.set(entry.date, (map.get(entry.date) ?? 0) + Number(entry.value ?? 0));
  });
  return map;
}

/** Скільки повних періодів метрики вкладається у вікно аналізу. */
function expectedForWindow(metric, days) {
  const perDay = metric.target / PERIOD_DAYS[metric.period];
  return perDay * days;
}

function currentPeriodStart(period, endDate) {
  if (period === 'week') return startOfWeek(endDate);
  if (period === 'month') return startOfMonth(endDate);
  return endDate;
}

function periodRange(period, dateIso) {
  const start = currentPeriodStart(period, dateIso);
  if (period === 'week') return { start, end: addDays(start, 6) };
  if (period === 'month') return { start, end: toISOEndOfMonth(fromISO(start)) };
  return { start, end: start };
}

function toISOEndOfMonth(date) {
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const m = `${last.getMonth() + 1}`.padStart(2, '0');
  return `${last.getFullYear()}-${m}-${`${last.getDate()}`.padStart(2, '0')}`;
}

function totalBetween(byDate, startIso, endIso) {
  let total = 0;
  for (let cursor = startIso; cursor <= endIso; cursor = addDays(cursor, 1)) {
    total += byDate.get(cursor) ?? 0;
  }
  return total;
}

/** Стрік: для щоденних метрик — дні підряд, для тижневих/місячних — періоди підряд із виконаною ціллю. */
function streakLength(metric, byDate, endDate) {
  if (metric.period === 'day') {
    let streak = 0;
    let cursor = endDate;
    // Сьогоднішній день ще не закінчився — не рвемо стрік, якщо запису немає.
    if (!(byDate.get(cursor) > 0)) cursor = addDays(cursor, -1);
    while (byDate.get(cursor) > 0) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  if (!metric.target) return 0;

  let streak = 0;
  let cursor = endDate;
  for (let i = 0; i < 24; i += 1) {
    const { start, end } = periodRange(metric.period, cursor);
    const total = totalBetween(byDate, start, end < endDate ? end : endDate);
    const hit = total >= metric.target;
    if (hit) streak += 1;
    else if (i > 0) break;
    cursor = addDays(start, -1);
  }
  return streak;
}

export function metricStats(metric, allEntries, { days = 28, endDate = today() } = {}) {
  const entries = allEntries.filter((entry) => entry.metricId === metric.id);
  const byDate = entriesByDate(entries);
  const window = lastDays(days, endDate);
  const series = window.map((date) => ({ date, value: byDate.get(date) ?? 0 }));

  const total = sum(series.map((point) => point.value));
  const expected = expectedForWindow(metric, days);
  const adherence = expected > 0 ? clamp(total / expected, 0, 1.4) : 0;

  const half = Math.floor(days / 2);
  const recent = sum(series.slice(days - half).map((p) => p.value));
  const previous = sum(series.slice(days - half * 2, days - half).map((p) => p.value));
  const trend = previous > 0 ? (recent - previous) / previous : recent > 0 ? 1 : 0;

  const periodStart = currentPeriodStart(metric.period, endDate);
  const periodTotal = sum(
    series.filter((point) => point.date >= periodStart).map((point) => point.value),
  );

  const logged = series.filter((point) => point.value > 0);

  return {
    metric,
    series,
    total,
    expected,
    adherence,
    trend,
    periodStart,
    periodTotal,
    periodProgress: metric.target > 0 ? clamp(periodTotal / metric.target, 0, 1) : 0,
    streak: streakLength(metric, byDate, endDate),
    activeDays: logged.length,
    lastEntry: entries.sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null,
    average: logged.length ? total / logged.length : 0,
  };
}

/**
 * Бал сфери 0–100: наполовину прогрес по цілях, наполовину — чи реально
 * тримається ритм метрик у вибраному вікні.
 */
export function areaStats(area, data, options = {}) {
  const goals = data.goals.filter((goal) => goal.areaId === area.id);
  const metrics = data.metrics.filter((metric) => metric.areaId === area.id);
  const metricList = metrics.map((metric) => metricStats(metric, data.entries, options));

  const goalProgress = goals.length
    ? avg(goals.map((goal) => (goal.status === 'done' ? 100 : goal.progress ?? 0)))
    : null;
  const adherence = metricList.length ? avg(metricList.map((stat) => clamp(stat.adherence, 0, 1))) : null;

  const score = (() => {
    if (goalProgress === null && adherence === null) return 0;
    if (adherence === null) return Math.round(goalProgress);
    if (goalProgress === null) return Math.round(adherence * 100);
    return Math.round(goalProgress * 0.45 + adherence * 100 * 0.55);
  })();

  const trend = metricList.length ? avg(metricList.map((stat) => stat.trend)) : 0;

  return {
    area,
    goals,
    metrics: metricList,
    score,
    goalProgress: goalProgress ?? 0,
    adherence: adherence ?? 0,
    trend,
    activity: sum(metricList.map((stat) => stat.activeDays)),
    activeGoals: goals.filter((goal) => goal.status === 'active').length,
    doneGoals: goals.filter((goal) => goal.status === 'done').length,
    weakestMetric: metricList.slice().sort((a, b) => a.adherence - b.adherence)[0] ?? null,
  };
}

export function checkinStats(checkins, { days = 28, endDate = today() } = {}) {
  const window = lastDays(days, endDate);
  const byDate = new Map(checkins.map((checkin) => [checkin.date, checkin]));
  const series = window.map((date) => {
    const checkin = byDate.get(date);
    return {
      date,
      mood: checkin?.mood ?? null,
      energy: checkin?.energy ?? null,
      sleepHours: checkin?.sleepHours ?? null,
      filled: Boolean(checkin),
    };
  });

  const values = (key) => series.map((point) => point[key]).filter((value) => value !== null);
  const half = Math.floor(days / 2);
  const partAvg = (key, from, to) =>
    avg(series.slice(from, to).map((point) => point[key]).filter((value) => value !== null));

  let streak = 0;
  let cursor = endDate;
  if (!byDate.has(cursor)) cursor = addDays(cursor, -1);
  while (byDate.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return {
    series,
    filledDays: series.filter((point) => point.filled).length,
    streak,
    mood: { value: avg(values('mood')), delta: partAvg('mood', days - half) - partAvg('mood', 0, days - half) },
    energy: { value: avg(values('energy')), delta: partAvg('energy', days - half) - partAvg('energy', 0, days - half) },
    sleep: { value: avg(values('sleepHours')), delta: partAvg('sleepHours', days - half) - partAvg('sleepHours', 0, days - half) },
  };
}

/** Кореляція Пірсона між серією самопочуття та щоденною активністю сфери. */
export function correlation(xs, ys) {
  const pairs = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => x !== null && y !== null);
  if (pairs.length < 5) return null;
  const mx = avg(pairs.map(([x]) => x));
  const my = avg(pairs.map(([, y]) => y));
  const cov = sum(pairs.map(([x, y]) => (x - mx) * (y - my)));
  const dx = Math.sqrt(sum(pairs.map(([x]) => (x - mx) ** 2)));
  const dy = Math.sqrt(sum(pairs.map(([, y]) => (y - my) ** 2)));
  if (!dx || !dy) return null;
  return cov / (dx * dy);
}

export function lifeSummary(data, options = {}) {
  const { days = 28, endDate = today() } = options;
  const areas = data.areas
    .slice()
    .sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0))
    .map((area) => areaStats(area, data, { days, endDate }));

  const weights = areas.map((stat) => stat.area.weight ?? 1);
  const lifeScore = weights.length
    ? Math.round(sum(areas.map((stat, i) => stat.score * weights[i])) / sum(weights))
    : 0;

  const scores = areas.map((stat) => stat.score);
  const balance = scores.length ? 100 - (Math.max(...scores) - Math.min(...scores)) : 100;

  const checkin = checkinStats(data.checkins, { days, endDate });
  const window = lastDays(days, endDate);
  const entriesInWindow = data.entries.filter((entry) => entry.date >= window[0] && entry.date <= endDate);

  const dailyActivity = window.map((date) => ({
    date,
    value: entriesInWindow.filter((entry) => entry.date === date).length,
  }));

  const goals = data.goals;
  const goalsByStatus = goals.reduce((acc, goal) => ({ ...acc, [goal.status]: (acc[goal.status] ?? 0) + 1 }), {});
  const overdue = goals.filter(
    (goal) => goal.targetDate && goal.status !== 'done' && goal.targetDate < endDate,
  );

  const moodSeries = checkin.series.map((point) => point.mood);
  const activityCorrelation = correlation(moodSeries, dailyActivity.map((point) => point.value));

  return {
    days,
    endDate,
    areas,
    lifeScore,
    balance: Math.max(0, Math.round(balance)),
    checkin,
    dailyActivity,
    entriesCount: entriesInWindow.length,
    goalsByStatus,
    goalsTotal: goals.length,
    avgGoalProgress: goals.length
      ? Math.round(avg(goals.map((goal) => (goal.status === 'done' ? 100 : goal.progress ?? 0))))
      : 0,
    overdue,
    strongest: areas.slice().sort((a, b) => b.score - a.score)[0] ?? null,
    weakest: areas.slice().sort((a, b) => a.score - b.score)[0] ?? null,
    activityCorrelation,
    hasHistory: data.entries.length > 0 || data.checkins.length > 0,
  };
}

export function formatMetricValue(metric, value) {
  const rounded = Math.round(Number(value ?? 0) * 10) / 10;
  if (metric.kind === 'money') return `${rounded.toLocaleString('uk-UA')} ₴`;
  if (metric.kind === 'minutes') return `${rounded} хв`;
  if (metric.kind === 'hours') return `${rounded} год`;
  if (metric.kind === 'scale') return `${rounded}/10`;
  return `${rounded} ${metric.unit ?? ''}`.trim();
}

export function scoreTone(score) {
  if (score >= 70) return 'good';
  if (score >= 45) return 'warn';
  return 'danger';
}
