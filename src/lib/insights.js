import { deadlineInfo, plural } from './date';
import { formatMetricValue } from './analytics';

const firstLine = (title) => title.split('\n')[0];

/**
 * Перетворює цифри в короткі спостереження — те, за чим система
 * взагалі має сенс: не просто графіки, а «на що звернути увагу».
 */
export function buildInsights(summary, data) {
  const items = [];
  const { areas, checkin, weakest, strongest, balance, overdue, activityCorrelation, days } = summary;

  if (!summary.hasHistory) {
    items.push({
      tone: 'accent',
      priority: 0,
      title: 'Історії ще немає',
      text: 'Заповни трекер за сьогодні — після кількох днів зʼявляться тренди, стріки й кореляції.',
    });
  }

  if (weakest && weakest.score < 45) {
    const weakMetric = weakest.weakestMetric;
    items.push({
      tone: 'danger',
      priority: 1,
      title: `${firstLine(weakest.area.title)} просідає`,
      text: weakMetric
        ? `Бал ${weakest.score}/100. Найслабше — «${weakMetric.metric.title}»: ${Math.round(
            weakMetric.adherence * 100,
          )}% від ритму за ${plural(days, 'день', 'дні', 'днів')}.`
        : `Бал ${weakest.score}/100, і в сфері немає метрик — додай хоч одну, щоб бачити рух.`,
    });
  }

  if (strongest && strongest.score >= 60) {
    items.push({
      tone: 'good',
      priority: 4,
      title: `${firstLine(strongest.area.title)} тримає ритм`,
      text: `Бал ${strongest.score}/100, активних цілей: ${strongest.activeGoals}. Цей темп можна вважати базовим рівнем.`,
    });
  }

  if (balance < 45 && areas.length > 2) {
    items.push({
      tone: 'warn',
      priority: 2,
      title: 'Перекіс між сферами',
      text: `Баланс ${balance}/100: розрив між найсильнішою і найслабшою сферою завеликий. Один тиждень фокусу на слабкій вирівняє картину.`,
    });
  }

  if (checkin.filledDays >= 6) {
    if (checkin.mood.delta <= -0.6) {
      items.push({
        tone: 'warn',
        priority: 2,
        title: 'Настрій знижується',
        text: `Друга половина періоду в середньому на ${Math.abs(checkin.mood.delta).toFixed(1)} бала нижча. Подивись, що змінилось у сні та навантаженні.`,
      });
    } else if (checkin.mood.delta >= 0.6) {
      items.push({
        tone: 'good',
        priority: 5,
        title: 'Настрій росте',
        text: `+${checkin.mood.delta.toFixed(1)} бала до попередньої половини періоду.`,
      });
    }

    if (checkin.sleep.value && checkin.sleep.value < 7) {
      items.push({
        tone: 'warn',
        priority: 3,
        title: 'Недосип',
        text: `Середній сон ${checkin.sleep.value.toFixed(1)} год — нижче 7. Це найдешевший спосіб підняти енергію в усіх сферах.`,
      });
    }
  }

  if (activityCorrelation !== null && Math.abs(activityCorrelation) >= 0.35) {
    items.push({
      tone: 'accent',
      priority: 3,
      title: activityCorrelation > 0 ? 'Активність тягне настрій вгору' : 'Перевантаження бʼє по настрою',
      text: `Кореляція між кількістю записів за день і настроєм r = ${activityCorrelation.toFixed(2)}.`,
    });
  }

  const streaks = areas
    .flatMap((area) => area.metrics)
    .filter((stat) => stat.streak >= 4)
    .sort((a, b) => b.streak - a.streak);

  if (streaks.length) {
    const best = streaks[0];
    items.push({
      tone: 'good',
      priority: 4,
      title: `Стрік: ${best.metric.title}`,
      text: `${plural(best.streak, 'період', 'періоди', 'періодів')} підряд з виконаним ритмом. Не рви ланцюг.`,
    });
  }

  const stale = areas
    .flatMap((area) => area.metrics)
    .filter((stat) => stat.total === 0 && stat.metric.target > 0);

  if (stale.length) {
    items.push({
      tone: 'warn',
      priority: 3,
      title: `${plural(stale.length, 'метрика', 'метрики', 'метрик')} без даних`,
      text: `${stale.slice(0, 3).map((stat) => `«${stat.metric.title}»`).join(', ')} — за період жодного запису. Або лог, або прибрати з системи.`,
    });
  }

  if (overdue.length) {
    items.push({
      tone: 'danger',
      priority: 1,
      title: `Прострочені цілі: ${overdue.length}`,
      text: overdue
        .slice(0, 3)
        .map((goal) => `${goal.title} (${deadlineInfo(goal.targetDate)?.label})`)
        .join(', '),
    });
  }

  const soon = data.goals
    .filter((goal) => goal.targetDate && goal.status !== 'done')
    .map((goal) => ({ goal, info: deadlineInfo(goal.targetDate) }))
    .filter(({ info }) => info && info.days >= 0 && info.days <= 14)
    .sort((a, b) => a.info.days - b.info.days);

  if (soon.length) {
    items.push({
      tone: 'warn',
      priority: 2,
      title: 'Близькі дедлайни',
      text: soon.map(({ goal, info }) => `${goal.title} — ${info.label}`).join(', '),
    });
  }

  const behindPeriod = areas
    .flatMap((area) => area.metrics)
    .filter((stat) => stat.metric.period !== 'day' && stat.periodProgress > 0 && stat.periodProgress < 0.5)
    .sort((a, b) => a.periodProgress - b.periodProgress);

  if (behindPeriod.length) {
    const stat = behindPeriod[0];
    items.push({
      tone: 'accent',
      priority: 5,
      title: `Дотягнути «${stat.metric.title}»`,
      text: `Зараз ${formatMetricValue(stat.metric, stat.periodTotal)} з ${formatMetricValue(
        stat.metric,
        stat.metric.target,
      )} за період.`,
    });
  }

  return items.sort((a, b) => a.priority - b.priority).slice(0, 6);
}
