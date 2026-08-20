import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EMPTY_DATA } from '../lib/storage/schema';
import { buildDemoHistory, buildSeed } from '../data/build';
import { newId } from '../lib/id';
import { today } from '../lib/date';
import { fanPositions } from '../lib/layout';

/**
 * Єдине джерело правди для даних життя.
 * Зміни застосовуються локально одразу, а потім летять у сховище —
 * інтерфейс не мерзне через мережу, а помилка синхронізації показується банером.
 */
export function useLifeData(adapter) {
  const [data, setData] = useState(EMPTY_DATA);
  const [status, setStatus] = useState('loading');
  const [syncError, setSyncError] = useState(null);
  // Дає екшенам доступ до свіжих даних без перестворення колбеків.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const loaded = await adapter.load();
        if (cancelled) return;
        if (loaded) {
          setData(loaded);
        } else {
          const seeded = await adapter.seed(buildSeed());
          if (cancelled) return;
          setData(seeded);
        }
        setStatus('ready');
      } catch (error) {
        if (cancelled) return;
        setSyncError(error.message);
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [adapter]);

  const run = useCallback(async (task) => {
    try {
      await task();
      setSyncError(null);
    } catch (error) {
      setSyncError(error.message);
    }
  }, []);

  const insert = useCallback(
    (collection, rows) => {
      setData((prev) => ({ ...prev, [collection]: [...prev[collection], ...rows] }));
      run(() => adapter.insert(collection, rows));
      return rows;
    },
    [adapter, run],
  );

  const update = useCallback(
    (collection, id, patch) => {
      setData((prev) => ({
        ...prev,
        [collection]: prev[collection].map((row) => (row.id === id ? { ...row, ...patch } : row)),
      }));
      run(() => adapter.update(collection, id, patch));
    },
    [adapter, run],
  );

  const remove = useCallback(
    (collection, ids) => {
      const list = Array.isArray(ids) ? ids : [ids];
      if (!list.length) return;
      setData((prev) => ({
        ...prev,
        [collection]: prev[collection].filter((row) => !list.includes(row.id)),
      }));
      run(() => adapter.remove(collection, list));
    },
    [adapter, run],
  );

  const replaceAll = useCallback(
    async (next) => {
      setStatus('loading');
      await run(async () => {
        const saved = await adapter.replaceAll(next);
        setData(saved ?? next);
      });
      setStatus('ready');
    },
    [adapter, run],
  );

  const actions = useMemo(() => {
    const current = () => dataRef.current;

    const addArea = ({ title, color, size = 190, weight = 1, x = 0, y = 0 }) => {
      const area = {
        id: newId('area'),
        key: null,
        title,
        color,
        size,
        weight,
        x,
        y,
        sortIndex: current().areas.length,
      };
      insert('areas', [area]);
      return area;
    };

    const removeArea = (areaId) => {
      const { goals, metrics, entries } = current();
      const metricIds = metrics.filter((m) => m.areaId === areaId).map((m) => m.id);
      remove('entries', entries.filter((e) => metricIds.includes(e.metricId)).map((e) => e.id));
      remove('metrics', metricIds);
      remove('goals', goals.filter((g) => g.areaId === areaId).map((g) => g.id));
      remove('areas', [areaId]);
    };

    const addGoal = ({ areaId, title, status: goalStatus = 'idea', progress = 0, targetDate = null, note = '', x, y }) => {
      const area = current().areas.find((a) => a.id === areaId);
      const siblings = current().goals.filter((g) => g.areaId === areaId);
      const center = { x: area?.x ?? 0, y: area?.y ?? 0 };
      const outward = (Math.atan2(center.y, center.x) * 180) / Math.PI;
      const fan = fanPositions({
        center,
        angleDeg: outward,
        areaSize: area?.size ?? 190,
        titles: [...siblings.map((g) => g.title), title],
      });
      const spot = fan[fan.length - 1] ?? center;

      const goal = {
        id: newId('goal'),
        areaId,
        title,
        status: goalStatus,
        progress,
        targetDate,
        note,
        x: Math.round(x ?? spot.x),
        y: Math.round(y ?? spot.y),
        sortIndex: siblings.length,
      };
      insert('goals', [goal]);
      return goal;
    };

    const removeGoal = (goalId) => {
      current()
        .metrics.filter((m) => m.goalId === goalId)
        .forEach((m) => update('metrics', m.id, { goalId: null }));
      remove('goals', [goalId]);
    };

    const addMetric = ({ areaId, goalId = null, title, unit = 'разів', kind = 'count', period = 'day', target = 1 }) => {
      const metric = {
        id: newId('metric'),
        areaId,
        goalId,
        title,
        unit,
        kind,
        period,
        target: Number(target) || 0,
        sortIndex: current().metrics.filter((m) => m.areaId === areaId).length,
      };
      insert('metrics', [metric]);
      return metric;
    };

    const removeMetric = (metricId) => {
      remove('entries', current().entries.filter((e) => e.metricId === metricId).map((e) => e.id));
      remove('metrics', [metricId]);
    };

    /** Встановлює значення метрики за день: створює, оновлює або прибирає запис. */
    const setEntry = (metricId, date, value, note = '') => {
      const existing = current().entries.find((e) => e.metricId === metricId && e.date === date);
      const numeric = Number(value);
      if (!numeric) {
        if (existing) remove('entries', [existing.id]);
        return;
      }
      if (existing) {
        update('entries', existing.id, { value: numeric, note });
      } else {
        insert('entries', [{ id: newId('entry'), metricId, date, value: numeric, note }]);
      }
    };

    const bumpEntry = (metricId, date, delta) => {
      const existing = current().entries.find((e) => e.metricId === metricId && e.date === date);
      const next = Math.max(0, (existing?.value ?? 0) + delta);
      setEntry(metricId, date, next, existing?.note ?? '');
    };

    const saveCheckin = (date, patch) => {
      const existing = current().checkins.find((c) => c.date === date);
      if (existing) {
        update('checkins', existing.id, patch);
        return;
      }
      insert('checkins', [
        { id: newId('checkin'), date, mood: null, energy: null, sleepHours: null, note: '', ...patch },
      ]);
    };

    const moveNode = (kind, id, x, y) => {
      update(kind === 'area' ? 'areas' : 'goals', id, { x: Math.round(x), y: Math.round(y) });
    };

    const fillDemoHistory = () => {
      const { metrics, entries, checkins } = current();
      if (entries.length || checkins.length) return;
      const demo = buildDemoHistory(metrics);
      insert('entries', demo.entries);
      insert('checkins', demo.checkins);
    };

    const clearHistory = () => {
      remove('entries', current().entries.map((e) => e.id));
      remove('checkins', current().checkins.map((c) => c.id));
    };

    const resetToBlueprint = () => replaceAll(buildSeed());

    const importData = (raw) => {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const next = Object.keys(EMPTY_DATA).reduce(
        (acc, key) => ({ ...acc, [key]: Array.isArray(parsed[key]) ? parsed[key] : [] }),
        {},
      );
      if (!next.areas.length) throw new Error('У файлі немає сфер життя');
      return replaceAll(next);
    };

    const exportData = () => ({
      exportedAt: new Date().toISOString(),
      version: 1,
      ...current(),
    });

    return {
      addArea,
      updateArea: (id, patch) => update('areas', id, patch),
      removeArea,
      addGoal,
      updateGoal: (id, patch) => update('goals', id, patch),
      removeGoal,
      addMetric,
      updateMetric: (id, patch) => update('metrics', id, patch),
      removeMetric,
      setEntry,
      bumpEntry,
      saveCheckin,
      moveNode,
      fillDemoHistory,
      clearHistory,
      resetToBlueprint,
      importData,
      exportData,
    };
  }, [insert, update, remove, replaceAll]);

  return {
    data,
    status,
    syncError,
    dismissSyncError: () => setSyncError(null),
    today: today(),
    actions,
  };
}
