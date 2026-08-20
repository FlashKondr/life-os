const MS_DAY = 24 * 60 * 60 * 1000;

export function toISO(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today() {
  return toISO(new Date());
}

export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, amount) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + amount);
  return toISO(d);
}

export function diffDays(fromIso, toIso) {
  return Math.round((fromISO(toIso) - fromISO(fromIso)) / MS_DAY);
}

/** Понеділок як перший день тижня. */
export function startOfWeek(iso) {
  const d = fromISO(iso);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return toISO(d);
}

export function startOfMonth(iso) {
  const d = fromISO(iso);
  return toISO(new Date(d.getFullYear(), d.getMonth(), 1));
}

/** Масив ISO-дат від найдавнішої до сьогодні включно. */
export function lastDays(count, endIso = today()) {
  return Array.from({ length: count }, (_, i) => addDays(endIso, i - count + 1));
}

const MONTHS_GENITIVE = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
];

const WEEKDAYS_SHORT = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function formatDay(iso) {
  const d = fromISO(iso);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
}

export function formatFullDay(iso) {
  const d = fromISO(iso);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]} ${d.getFullYear()}`;
}

export function weekdayShort(iso) {
  return WEEKDAYS_SHORT[fromISO(iso).getDay()];
}

export function isWeekend(iso) {
  const day = fromISO(iso).getDay();
  return day === 0 || day === 6;
}

/** «залишилось N днів» / «прострочено на N днів» для дедлайнів цілей. */
export function deadlineInfo(iso, from = today()) {
  if (!iso) return null;
  const days = diffDays(from, iso);
  if (days === 0) return { days, tone: 'warn', label: 'сьогодні дедлайн' };
  if (days < 0) return { days, tone: 'danger', label: `прострочено на ${plural(-days, 'день', 'дні', 'днів')}` };
  if (days <= 14) return { days, tone: 'warn', label: `${plural(days, 'день', 'дні', 'днів')} до дедлайну` };
  return { days, tone: 'muted', label: `до ${formatDay(iso)}` };
}

export function plural(n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} ${many}`;
  if (last === 1) return `${n} ${one}`;
  if (last >= 2 && last <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}
