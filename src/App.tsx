import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { TRACKS, TOPICS, TOPIC_MAP } from './data/topics';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { CurriculumAtlas } from './components/CurriculumAtlas';
import { TopicView } from './components/TopicView';
import { SearchModal } from './components/SearchModal';
import { ClusterCalculatorView } from './components/ClusterCalculatorView';
import { SparkConfView } from './components/SparkConfView';
import { applyRouteSeo, RouteState } from './utils/seo';

const FunctionsLabView = lazy(() =>
  import('./components/FunctionsLabView').then((m) => ({ default: m.FunctionsLabView }))
);
const SqlFunctionsPracticeView = lazy(() =>
  import('./components/SqlFunctionsPracticeView').then((m) => ({
    default: m.SqlFunctionsPracticeView,
  }))
);
const StudyHubView = lazy(() =>
  import('./components/StudyHubView').then((m) => ({ default: m.StudyHubView }))
);

function parseRouteFromHash(): RouteState {
  const hash = window.location.hash;
  if (hash === '#/functions') {
    return { mode: 'functions', topicId: null, subId: null };
  }
  if (hash.startsWith('#/functions/')) {
    return { mode: 'functions', topicId: null, subId: hash.slice('#/functions/'.length) };
  }
  if (hash === '#/sql-functions') {
    return { mode: 'sql-functions', topicId: null, subId: null };
  }
  if (hash.startsWith('#/sql-functions/')) {
    return { mode: 'sql-functions', topicId: null, subId: hash.slice('#/sql-functions/'.length) };
  }
  if (hash === '#/study-hub') {
    return { mode: 'study-hub', topicId: null, subId: null };
  }
  if (hash.startsWith('#/study-hub/')) {
    return { mode: 'study-hub', topicId: null, subId: hash.slice('#/study-hub/'.length) };
  }
  if (hash === '#/calculator' || hash.startsWith('#/calculator/')) {
    return { mode: 'calculator', topicId: null, subId: null };
  }
  if (hash === '#/spark-conf') {
    return { mode: 'spark-conf', topicId: null, subId: null };
  }
  if (hash.startsWith('#/spark-conf/')) {
    return { mode: 'spark-conf', topicId: null, subId: hash.slice('#/spark-conf/'.length) };
  }
  if (hash.startsWith('#/topic/')) {
    const id = hash.slice('#/topic/'.length);
    if (TOPIC_MAP[id]) return { mode: 'topic', topicId: id, subId: null };
  }
  return { mode: 'home', topicId: null, subId: null };
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('animatedpyspark_theme_v2');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [route, setRoute] = useState<RouteState>(() => parseRouteFromHash());
  const activeTopicId = route.mode === 'topic' ? route.topicId : null;
  const isFunctionsLab = route.mode === 'functions';
  const isSqlFunctions = route.mode === 'sql-functions';
  const isStudyHub = route.mode === 'study-hub';
  const isCalculator = route.mode === 'calculator';
  const isSparkConf = route.mode === 'spark-conf';

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('sparkforge_completed');
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync HTML dark class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('animatedpyspark_theme_v2', theme);
  }, [theme]);

  // Update dynamic title, meta description, Open Graph, and JSON-LD schema per route
  useEffect(() => {
    applyRouteSeo(route);
  }, [route]);

  // Persist completion
  useEffect(() => {
    localStorage.setItem(
      'sparkforge_completed',
      JSON.stringify(Array.from(completedIds))
    );
  }, [completedIds]);

  // Listen to browser back/forward hash changes (ideal for github.io!)
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global Ctrl+K / Cmd+K search shortcut + [ / ] topic stepper
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      } else if (!isTyping && (e.key === '[' || e.key === ']')) {
        const idx = activeTopicId
          ? TOPICS.findIndex((t) => t.id === activeTopicId)
          : -1;
        if (e.key === ']' && idx < TOPICS.length - 1) {
          const next = idx === -1 ? TOPICS[0] : TOPICS[idx + 1];
          window.location.hash = `#/topic/${next.id}`;
          setRoute({ mode: 'topic', topicId: next.id, subId: null });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (e.key === '[' && idx > 0) {
          const prev = TOPICS[idx - 1];
          window.location.hash = `#/topic/${prev.id}`;
          setRoute({ mode: 'topic', topicId: prev.id, subId: null });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTopicId]);

  const selectTopic = useCallback((topicId: string) => {
    window.location.hash = `#/topic/${topicId}`;
    setRoute({ mode: 'topic', topicId, subId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback(() => {
    window.location.hash = '#/';
    setRoute({ mode: 'home', topicId: null, subId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openFunctionsLab = useCallback((fnId?: string) => {
    window.location.hash = fnId ? `#/functions/${fnId}` : '#/functions';
    setRoute({ mode: 'functions', topicId: null, subId: fnId ?? null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openSqlFunctions = useCallback((targetId?: string) => {
    window.location.hash = targetId ? `#/sql-functions/${targetId}` : '#/sql-functions';
    setRoute({ mode: 'sql-functions', topicId: null, subId: targetId ?? null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openStudyHub = useCallback((tab?: 'sheets' | 'triage' | 'qa') => {
    window.location.hash = tab ? `#/study-hub/${tab}` : '#/study-hub';
    setRoute({ mode: 'study-hub', topicId: null, subId: tab ?? null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCalculator = useCallback(() => {
    window.location.hash = '#/calculator';
    setRoute({ mode: 'calculator', topicId: null, subId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openSparkConf = useCallback((confId?: string) => {
    window.location.hash = confId ? `#/spark-conf/${confId}` : '#/spark-conf';
    setRoute({ mode: 'spark-conf', topicId: null, subId: confId ?? null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleComplete = useCallback((topicId: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  }, []);

  const activeTopic = activeTopicId ? TOPIC_MAP[activeTopicId] || null : null;
  const activeIndex = activeTopic
    ? TOPICS.findIndex((t) => t.id === activeTopic.id)
    : -1;
  const prevTopic = activeIndex > 0 ? TOPICS[activeIndex - 1] : null;
  const nextTopic =
    activeIndex >= 0 && activeIndex < TOPICS.length - 1
      ? TOPICS[activeIndex + 1]
      : null;
  const activeTrack = activeTopic
    ? TRACKS.find((tr) => tr.id === activeTopic.trackId) || TRACKS[0]
    : null;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        completedCount={completedIds.size}
        totalCount={TOPICS.length}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onOpenSearch={() => setSearchOpen(true)}
        onGoHome={goHome}
        onOpenFunctionsLab={() => openFunctionsLab()}
        onOpenSqlFunctions={() => openSqlFunctions()}
        onOpenStudyHub={() => openStudyHub()}
        onOpenCalculator={openCalculator}
        onOpenSparkConf={() => openSparkConf()}
        isHome={route.mode === 'home'}
        isFunctionsLab={isFunctionsLab}
        isSqlFunctions={isSqlFunctions}
        isStudyHub={isStudyHub}
        isCalculator={isCalculator}
        isSparkConf={isSparkConf}
      />

      <div className="mx-auto flex max-w-[1600px]">
        {route.mode !== 'home' && (
          <Sidebar
            tracks={TRACKS}
            topics={TOPICS}
            activeTopicId={activeTopic?.id ?? null}
            isFunctionsLab={isFunctionsLab}
            isSqlFunctions={isSqlFunctions}
            isStudyHub={isStudyHub}
            isCalculator={isCalculator}
            isSparkConf={isSparkConf}
            completedIds={completedIds}
            onSelectTopic={selectTopic}
            onGoHome={goHome}
            onOpenFunctionsLab={() => openFunctionsLab()}
            onOpenSqlFunctions={() => openSqlFunctions()}
            onOpenStudyHub={() => openStudyHub()}
            onOpenCalculator={openCalculator}
            onOpenSparkConf={() => openSparkConf()}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-6xl">
            {isFunctionsLab ? (
              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] font-mono text-xs text-indigo-500">
                    Loading PySpark Functions Line-by-Line Internals Workbench...
                  </div>
                }
              >
                <FunctionsLabView
                  initialFunctionId={route.subId}
                  onSelectFunctionUrl={openFunctionsLab}
                />
              </Suspense>
            ) : isSqlFunctions ? (
              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] font-mono text-xs text-emerald-500">
                    Loading 36 PySpark SQL Functions · 288 Animated Practice Problems...
                  </div>
                }
              >
                <SqlFunctionsPracticeView
                  initialTarget={route.subId}
                  onSelectFunctionUrl={openSqlFunctions}
                />
              </Suspense>
            ) : isStudyHub ? (
              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] font-mono text-xs text-teal-500">
                    Loading PySpark Cheat Sheets, 1 TB Playbook &amp; Scenario Q&amp;A...
                  </div>
                }
              >
                <StudyHubView
                  key={route.subId || 'sheets'}
                  onSelectTopic={selectTopic}
                  initialTab={
                    route.subId === 'triage' || route.subId === 'qa' || route.subId === 'sheets'
                      ? route.subId
                      : 'sheets'
                  }
                />
              </Suspense>
            ) : isCalculator ? (
              <ClusterCalculatorView />
            ) : isSparkConf ? (
              <SparkConfView
                initialConfId={route.subId}
                onSelectConf={openSparkConf}
                onOpenCalculator={openCalculator}
                onSelectTopic={selectTopic}
              />
            ) : activeTopic && activeTrack ? (
              <TopicView
                key={activeTopic.id}
                topic={activeTopic}
                track={activeTrack}
                isCompleted={completedIds.has(activeTopic.id)}
                onToggleComplete={toggleComplete}
                prevTopic={prevTopic}
                nextTopic={nextTopic}
                onSelectTopic={selectTopic}
              />
            ) : (
              <CurriculumAtlas
                tracks={TRACKS}
                topics={TOPICS}
                completedIds={completedIds}
                onSelectTopic={selectTopic}
                onOpenFunctionsLab={openFunctionsLab}
                onOpenSqlFunctions={openSqlFunctions}
                onOpenStudyHub={openStudyHub}
                onOpenCalculator={openCalculator}
                onOpenSparkConf={openSparkConf}
              />
            )}
          </div>
        </main>
      </div>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        topics={TOPICS}
        onSelectTopic={selectTopic}
        onOpenStudyHub={() => openStudyHub()}
        onOpenCalculator={openCalculator}
        onOpenSparkConf={() => openSparkConf()}
      />
    </div>
  );
}

export default App;
