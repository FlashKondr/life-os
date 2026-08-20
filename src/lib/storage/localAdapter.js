import { COLLECTION_KEYS, EMPTY_DATA } from './schema';

const STORAGE_KEY = 'lifeos.data.v1';

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalize(parsed);
  } catch {
    return null;
  }
}

function write(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function normalize(data) {
  return COLLECTION_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: Array.isArray(data?.[key]) ? data[key] : [] }),
    {},
  );
}

/** Зберігає все у localStorage — режим «без бекенду». */
export function createLocalAdapter() {
  let cache = read();

  const persist = () => write(cache);

  return {
    mode: 'local',
    label: 'Локально в браузері',

    async load() {
      cache = cache ?? read();
      return cache ? structuredClone(cache) : null;
    },

    async seed(data) {
      cache = normalize(data);
      persist();
      return structuredClone(cache);
    },

    async insert(collection, rows) {
      cache = cache ?? { ...EMPTY_DATA };
      cache[collection] = [...cache[collection], ...rows];
      persist();
      return rows;
    },

    async update(collection, id, patch) {
      cache[collection] = cache[collection].map((row) => (row.id === id ? { ...row, ...patch } : row));
      persist();
    },

    async remove(collection, ids) {
      const set = new Set(ids);
      cache[collection] = cache[collection].filter((row) => !set.has(row.id));
      persist();
    },

    async replaceAll(data) {
      cache = normalize(data);
      persist();
      return structuredClone(cache);
    },

    async wipe() {
      cache = { ...EMPTY_DATA };
      localStorage.removeItem(STORAGE_KEY);
    },
  };
}
