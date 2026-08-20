import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Database, HardDrive, LayoutDashboard, ListChecks, LogOut, Map, Target } from 'lucide-react';
import AuthScreen from './components/AuthScreen';
import Dashboard from './views/Dashboard';
import LifeMap from './views/LifeMap';
import Goals from './views/Goals';
import Tracker from './views/Tracker';
import DataVault from './views/DataVault';
import { Badge, Banner } from './components/ui/Primitives';
import { useLifeData } from './hooks/useLifeData';
import { createLocalAdapter } from './lib/storage/localAdapter';
import { createSupabaseAdapter } from './lib/storage/supabaseAdapter';
import { isSupabaseConfigured, supabase } from './lib/supabaseClient';
import { lifeSummary } from './lib/analytics';

const LOCAL_MODE_KEY = 'lifeos.localMode';

const VIEWS = [
  { key: 'dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { key: 'map', label: 'Карта життя', icon: Map },
  { key: 'goals', label: 'Цілі', icon: Target },
  { key: 'tracker', label: 'Трекер', icon: ListChecks },
  { key: 'data', label: 'Дані', icon: Database },
];

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [localMode, setLocalMode] = useState(() => localStorage.getItem(LOCAL_MODE_KEY) === '1');

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  const useLocal = localMode || !isSupabaseConfigured;

  if (!authReady) return <div className="loader">Завантаження LifeOS…</div>;
  if (!useLocal && !session) {
    return (
      <AuthScreen
        onLocalMode={() => {
          localStorage.setItem(LOCAL_MODE_KEY, '1');
          setLocalMode(true);
        }}
      />
    );
  }

  return (
    <Workspace
      key={useLocal ? 'local' : session.user.id}
      userId={useLocal ? null : session.user.id}
      userEmail={useLocal ? null : session.user.email}
      onExitLocalMode={() => {
        localStorage.removeItem(LOCAL_MODE_KEY);
        setLocalMode(false);
      }}
    />
  );
}

function Workspace({ userId, userEmail, onExitLocalMode }) {
  const adapter = useMemo(() => (userId ? createSupabaseAdapter(userId) : createLocalAdapter()), [userId]);
  const { data, status, syncError, dismissSyncError, today, actions } = useLifeData(adapter);

  const [view, setView] = useState('dashboard');
  const [days, setDays] = useState(28);
  const [selection, setSelection] = useState(null);

  const summary = useMemo(() => lifeSummary(data, { days, endDate: today }), [data, days, today]);

  if (status === 'loading') return <div className="loader">Збираємо твої дані…</div>;

  const openArea = (areaId) => {
    setSelection({ kind: 'area', id: areaId });
    setView('map');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◎</span> LifeOS
        </div>

        <nav className="nav">
          {VIEWS.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.key} type="button" data-active={view === item.key} onClick={() => setView(item.key)}>
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <Badge tone={adapter.mode === 'supabase' ? 'good' : 'warn'}>
            {adapter.mode === 'supabase' ? <Database size={12} /> : <HardDrive size={12} />}
            {adapter.mode === 'supabase' ? userEmail : 'Локальний режим'}
          </Badge>
          {adapter.mode === 'supabase' ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => supabase.auth.signOut()}>
              <LogOut size={15} /> Вийти
            </button>
          ) : (
            isSupabaseConfigured && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onExitLocalMode}>
                <LogOut size={15} /> До входу
              </button>
            )
          )}
        </div>
      </header>

      {syncError && (
        <div style={{ padding: '10px 24px 0' }}>
          <Banner
            tone="danger"
            icon={<AlertTriangle size={16} />}
            actions={
              <button type="button" className="btn btn-sm btn-ghost" onClick={dismissSyncError}>
                Зрозуміло
              </button>
            }
          >
            Зміни збережено локально, але синхронізація не пройшла: {syncError}
          </Banner>
        </div>
      )}

      <main className="app-body">
        {view === 'map' ? (
          <LifeMap
            data={data}
            summary={summary}
            actions={actions}
            selection={selection}
            onSelectionChange={setSelection}
          />
        ) : (
          <div className="scroll-area">
            {view === 'dashboard' && (
              <Dashboard
                summary={summary}
                data={data}
                days={days}
                onDaysChange={setDays}
                actions={actions}
                onSelectArea={openArea}
                todayIso={today}
              />
            )}
            {view === 'goals' && <Goals data={data} summary={summary} actions={actions} />}
            {view === 'tracker' && <Tracker data={data} summary={summary} actions={actions} todayIso={today} />}
            {view === 'data' && (
              <DataVault
                data={data}
                actions={actions}
                storageMode={adapter.mode}
                storageLabel={adapter.label}
                userEmail={userEmail}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
