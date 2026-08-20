import { supabase } from '../supabaseClient';
import { COLLECTIONS, COLLECTION_KEYS, toCamel, toSnake } from './schema';

function stripInternal(row) {
  const { userId: _userId, createdAt: _createdAt, ...rest } = row;
  return rest;
}

/** Пише в Supabase; кожен рядок привʼязаний до user_id. */
export function createSupabaseAdapter(userId) {
  const withUser = (row) => toSnake({ ...row, userId });

  return {
    mode: 'supabase',
    label: 'Supabase (синхронізація)',

    async load() {
      const results = await Promise.all(
        COLLECTION_KEYS.map(async (key) => {
          const { data, error } = await supabase.from(COLLECTIONS[key]).select('*').eq('user_id', userId);
          if (error) throw new Error(`${COLLECTIONS[key]}: ${error.message}`);
          return [key, data.map((row) => stripInternal(toCamel(row)))];
        }),
      );
      const data = Object.fromEntries(results);
      const isEmpty = COLLECTION_KEYS.every((key) => data[key].length === 0);
      return isEmpty ? null : data;
    },

    async seed(data) {
      for (const key of COLLECTION_KEYS) {
        if (data[key].length) await this.insert(key, data[key]);
      }
      return data;
    },

    async insert(collection, rows) {
      const { error } = await supabase.from(COLLECTIONS[collection]).insert(rows.map(withUser));
      if (error) throw new Error(error.message);
      return rows;
    },

    async update(collection, id, patch) {
      const { error } = await supabase
        .from(COLLECTIONS[collection])
        .update(toSnake(patch))
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },

    async remove(collection, ids) {
      const { error } = await supabase
        .from(COLLECTIONS[collection])
        .delete()
        .in('id', ids)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },

    async replaceAll(data) {
      await this.wipe();
      return this.seed(data);
    },

    async wipe() {
      for (const key of COLLECTION_KEYS) {
        const { error } = await supabase.from(COLLECTIONS[key]).delete().eq('user_id', userId);
        if (error) throw new Error(error.message);
      }
    },
  };
}
