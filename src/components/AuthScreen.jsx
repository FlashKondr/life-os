import { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { Field } from './ui/Primitives';
import { supabase } from '../lib/supabaseClient';

export default function AuthScreen({ onLocalMode }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    const action =
      mode === 'signin'
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });

    const { data, error: authError } = await action;

    if (authError) setError(authError.message);
    else if (mode === 'signup' && !data.session) setNotice('Акаунт створено. Підтверди email і увійди.');

    setLoading(false);
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div>
          <div className="brand" style={{ fontSize: 20 }}>
            <span className="brand-mark">◎</span> LifeOS
          </div>
          <p className="sub" style={{ marginTop: 8 }}>
            Аналітика власного життя: сфери, цілі, метрики та щоденні дані в одному місці.
          </p>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Email">
            <input
              className="input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Пароль">
            <input
              className="input"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>

          {error && <p className="sub" style={{ color: 'var(--danger)' }}>{error}</p>}
          {notice && <p className="sub" style={{ color: 'var(--good)' }}>{notice}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 size={16} className="spin" /> : <LogIn size={16} />}
            {mode === 'signin' ? 'Увійти' : 'Створити акаунт'}
          </button>
        </form>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
        >
          {mode === 'signin' ? 'Немає акаунту? Зареєструватись' : 'Вже є акаунт? Увійти'}
        </button>

        <div className="row" style={{ gap: 10 }}>
          <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span className="sub">або</span>
          <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <button type="button" className="btn" onClick={onLocalMode}>
          Працювати локально в браузері
        </button>
        <p className="sub">
          Локальний режим не потребує акаунту: дані зберігаються в цьому браузері, їх можна експортувати у JSON і
          перенести пізніше.
        </p>
      </div>
    </div>
  );
}
