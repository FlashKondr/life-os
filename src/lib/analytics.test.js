import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import { addDays, diffDays, plural, startOfWeek } from './date';
import { areaStats, correlation, lifeSummary, metricStats } from './analytics';

const END = '2026-08-20'; // четвер
const metric = (patch = {}) => ({
  id: 'm1',
  areaId: 'a1',
  goalId: null,
  title: 'Тест',
  unit: 'разів',
  kind: 'count',
  period: 'day',
  target: 1,
  ...patch,
});

const entry = (date, value = 1, metricId = 'm1') => ({ id: `e-${date}-${metricId}`, metricId, date, value });

describe('date', () => {
  it('починає тиждень з понеділка', () => {
    assert.equal(startOfWeek('2026-08-20'), '2026-08-17');
    assert.equal(startOfWeek('2026-08-17'), '2026-08-17');
    assert.equal(startOfWeek('2026-08-16'), '2026-08-10');
  });

  it('додає дні через межу місяця', () => {
    assert.equal(addDays('2026-08-31', 1), '2026-09-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(diffDays('2026-08-01', '2026-08-20'), 19);
  });

  it('узгоджує числівники', () => {
    assert.equal(plural(1, 'день', 'дні', 'днів'), '1 день');
    assert.equal(plural(3, 'день', 'дні', 'днів'), '3 дні');
    assert.equal(plural(11, 'день', 'дні', 'днів'), '11 днів');
  });
});

describe('metricStats', () => {
  it('рахує ритм щоденної метрики як факт проти норми за вікно', () => {
    const entries = [entry(END), entry(addDays(END, -1)), entry(addDays(END, -2))];
    const stat = metricStats(metric(), entries, { days: 7, endDate: END });

    assert.equal(stat.total, 3);
    assert.equal(stat.expected, 7);
    assert.ok(Math.abs(stat.adherence - 3 / 7) < 1e-9);
    assert.equal(stat.activeDays, 3);
  });

  it('перераховує тижневу норму на вікно аналізу', () => {
    const entries = [entry(END, 2), entry(addDays(END, -7), 2)];
    const stat = metricStats(metric({ period: 'week', target: 2 }), entries, { days: 28, endDate: END });

    assert.equal(stat.expected, 8);
    assert.equal(stat.total, 4);
    assert.equal(stat.periodTotal, 2, 'у поточному тижні лише один запис на 2');
    assert.equal(stat.periodProgress, 1);
  });

  it('веде стрік щоденної метрики і не рве його через незаповнене сьогодні', () => {
    const withToday = [entry(END), entry(addDays(END, -1)), entry(addDays(END, -2))];
    assert.equal(metricStats(metric(), withToday, { days: 14, endDate: END }).streak, 3);

    const withoutToday = [entry(addDays(END, -1)), entry(addDays(END, -2))];
    assert.equal(metricStats(metric(), withoutToday, { days: 14, endDate: END }).streak, 2);

    const broken = [entry(END), entry(addDays(END, -2))];
    assert.equal(metricStats(metric(), broken, { days: 14, endDate: END }).streak, 1);
  });

  it('рахує стрік тижневої метрики по виконаних періодах', () => {
    const hitWeek = (weekStart) => [entry(weekStart, 1), entry(addDays(weekStart, 1), 1)];
    const entries = [
      ...hitWeek('2026-08-17'),
      ...hitWeek('2026-08-10'),
      ...hitWeek('2026-08-03'),
      entry('2026-07-27', 1),
    ];
    const stat = metricStats(metric({ period: 'week', target: 2 }), entries, { days: 60, endDate: END });
    assert.equal(stat.streak, 3, 'останній тиждень із одним записом обриває стрік');
  });

  it('не рве стрік через незакритий поточний тиждень', () => {
    const entries = [entry('2026-08-10', 2), entry('2026-08-03', 2)];
    const stat = metricStats(metric({ period: 'week', target: 2 }), entries, { days: 60, endDate: END });
    assert.equal(stat.streak, 2);
  });

  it('дає тренд за порівнянням половин вікна', () => {
    const entries = [entry(END, 4), entry(addDays(END, -1), 4), entry(addDays(END, -6), 2)];
    const stat = metricStats(metric(), entries, { days: 8, endDate: END });
    assert.ok(stat.trend > 0, 'друга половина активніша за першу');
  });
});

describe('areaStats', () => {
  const area = { id: 'a1', title: 'Здоровʼя', color: '#F04422', size: 200, weight: 1, sortIndex: 0 };

  it('змішує прогрес цілей і ритм метрик у бал 0–100', () => {
    const data = {
      areas: [area],
      goals: [
        { id: 'g1', areaId: 'a1', title: 'Ціль', status: 'active', progress: 100 },
        { id: 'g2', areaId: 'a1', title: 'Готова', status: 'done', progress: 0 },
      ],
      metrics: [metric()],
      entries: [],
      checkins: [],
    };

    const stat = areaStats(area, data, { days: 7, endDate: END });
    assert.equal(stat.goalProgress, 100, 'завершена ціль рахується як 100%');
    assert.equal(stat.adherence, 0);
    assert.equal(stat.score, 45, 'без ритму залишається лише вага цілей');
  });

  it('без метрик спирається лише на цілі', () => {
    const data = {
      areas: [area],
      goals: [{ id: 'g1', areaId: 'a1', title: 'Ціль', status: 'active', progress: 60 }],
      metrics: [],
      entries: [],
      checkins: [],
    };
    assert.equal(areaStats(area, data, { days: 7, endDate: END }).score, 60);
  });
});

describe('lifeSummary', () => {
  const data = {
    areas: [
      { id: 'a1', title: 'Сильна', color: '#43BE60', size: 190, weight: 1, sortIndex: 0 },
      { id: 'a2', title: 'Слабка', color: '#F04422', size: 190, weight: 1, sortIndex: 1 },
    ],
    goals: [
      { id: 'g1', areaId: 'a1', title: 'Ціль', status: 'active', progress: 100 },
      { id: 'g2', areaId: 'a2', title: 'Ціль', status: 'idea', progress: 0 },
    ],
    metrics: [],
    entries: [],
    checkins: [
      { id: 'c1', date: END, mood: 8, energy: 7, sleepHours: 7.5 },
      { id: 'c2', date: addDays(END, -1), mood: 6, energy: 5, sleepHours: 6.5 },
    ],
  };

  it('зважує сфери й показує перекіс через баланс', () => {
    const summary = lifeSummary(data, { days: 7, endDate: END });
    assert.equal(summary.lifeScore, 50);
    assert.equal(summary.balance, 0, 'розрив 100 балів = нульовий баланс');
    assert.equal(summary.strongest.area.id, 'a1');
    assert.equal(summary.weakest.area.id, 'a2');
  });

  it('рахує чек-іни, стрік і середні', () => {
    const summary = lifeSummary(data, { days: 7, endDate: END });
    assert.equal(summary.checkin.filledDays, 2);
    assert.equal(summary.checkin.streak, 2);
    assert.equal(summary.checkin.mood.value, 7);
    assert.equal(summary.hasHistory, true);
  });

  it('порожня система не падає', () => {
    const summary = lifeSummary({ areas: [], goals: [], metrics: [], entries: [], checkins: [] }, { days: 7, endDate: END });
    assert.equal(summary.lifeScore, 0);
    assert.equal(summary.balance, 100);
    assert.equal(summary.hasHistory, false);
    assert.equal(summary.activityCorrelation, null);
  });
});

describe('correlation', () => {
  it('дає 1 для лінійного зростання і null для коротких серій', () => {
    assert.ok(Math.abs(correlation([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]) - 1) < 1e-12);
    assert.equal(correlation([1, 2], [2, 4]), null);
    assert.equal(correlation([1, 1, 1, 1, 1], [1, 2, 3, 4, 5]), null, 'без дисперсії кореляції немає');
  });
});
