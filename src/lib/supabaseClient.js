import { createClient } from '@supabase/supabase-js';

/*
  Ключі беремо з .env (див. .env.example). Publishable/anon-ключ проєкту
  залишений як резервне значення, щоб існуюче середовище не зламалось —
  доступ до даних усе одно закриває RLS у Supabase.
*/
const FALLBACK_URL = 'https://fexpnichfosetfjvgulu.supabase.co';
const FALLBACK_KEY = 'sb_publishable_oQx5qOZz0F8bJEoomPS9lg_oLpZ5fFZ';

const url = import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_KEY;

export const isSupabaseConfigured = Boolean(url && key);

export const supabase = isSupabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
