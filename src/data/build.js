import { AREA_BLUEPRINT } from './seed';
import { newId } from '../lib/id';
import { addDays, today } from '../lib/date';
import { fanPositions, polar } from '../lib/layout';

export function buildSeed() {
  const areas = [];
  const goals = [];
  const metrics = [];

  AREA_BLUEPRINT.forEach((blueprint, index) => {
    const center = polar(blueprint.angle, blueprint.radius);
    const areaId = newId('area');
    areas.push({
      id: areaId,
      key: blueprint.key,
      title: blueprint.title,
      color: blueprint.color,
      size: blueprint.size,
      weight: blueprint.weight,
      x: Math.round(center.x),
      y: Math.round(center.y),
      sortIndex: index,
    });

    const positions = fanPositions({
      center,
      angleDeg: blueprint.angle,
      areaSize: blueprint.size,
      titles: blueprint.goals.map((goal) => goal.title),
    });
    const goalIdByKey = {};

    blueprint.goals.forEach((goal, goalIndex) => {
      const goalId = newId('goal');
      goalIdByKey[goal.key] = goalId;
      goals.push({
        id: goalId,
        areaId,
        title: goal.title,
        status: goal.status,
        progress: goal.progress,
        targetDate: null,
        note: '',
        x: Math.round(positions[goalIndex].x),
        y: Math.round(positions[goalIndex].y),
        sortIndex: goalIndex,
      });
    });

    blueprint.metrics.forEach((metric, metricIndex) => {
      metrics.push({
        id: newId('metric'),
        areaId,
        goalId: metric.goalKey ? goalIdByKey[metric.goalKey] ?? null : null,
        title: metric.title,
        unit: metric.unit,
        kind: metric.kind,
        period: metric.period,
        target: metric.target,
        sortIndex: metricIndex,
      });
    });
  });

  return { areas, goals, metrics, entries: [], checkins: [] };
}

/* --- Демо-історія: щоб дашборд можна було подивитись до того, як з'явиться реальна історія --- */

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERIOD_DAYS = { day: 1, week: 7, month: 30 };

export function buildDemoHistory(metrics, days = 45) {
  const random = mulberry32(20260820);
  const entries = [];
  const checkins = [];
  const end = today();

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = addDays(end, -i);
    const momentum = 0.55 + 0.4 * (1 - i / days);

    checkins.push({
      id: newId('checkin'),
      date,
      mood: clampScale(5.5 + momentum * 2 + (random() - 0.5) * 2.4),
      energy: clampScale(5 + momentum * 2.2 + (random() - 0.5) * 2.6),
      sleepHours: Math.round((6.4 + momentum * 0.9 + (random() - 0.5) * 1.6) * 10) / 10,
      note: '',
    });

    metrics.forEach((metric) => {
      const perDayTarget = metric.target / PERIOD_DAYS[metric.period];
      const chance = Math.min(0.95, momentum * (metric.period === 'day' ? 0.95 : 0.55));
      if (random() > chance) return;
      const scale = metric.period === 'day' ? 1 : PERIOD_DAYS[metric.period] * 0.9;
      const raw = perDayTarget * scale * (0.5 + random() * momentum * 1.1);
      const value = metric.kind === 'money' ? Math.round(raw / 100) * 100 : Math.max(1, Math.round(raw));
      entries.push({ id: newId('entry'), metricId: metric.id, date, value, note: '' });
    });
  }

  return { entries, checkins };
}

function clampScale(value) {
  return Math.max(1, Math.min(10, Math.round(value)));
}
