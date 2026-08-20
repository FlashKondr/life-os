/** Колекції системи: ключ у стані → таблиця в Supabase. */
export const COLLECTIONS = {
  areas: 'life_areas',
  goals: 'life_goals',
  metrics: 'life_metrics',
  entries: 'life_entries',
  checkins: 'life_checkins',
};

export const COLLECTION_KEYS = Object.keys(COLLECTIONS);

export const EMPTY_DATA = Object.freeze(
  COLLECTION_KEYS.reduce((acc, key) => ({ ...acc, [key]: [] }), {}),
);

export function toSnake(row) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), v]),
  );
}

export function toCamel(row) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]),
  );
}
