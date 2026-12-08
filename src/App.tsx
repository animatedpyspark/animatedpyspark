import { useState, useEffect, useCallback } from 'react';
import { TRACKS, TOPICS, TOPIC_MAP } from './data/topics';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { CurriculumAtlas } from './components/CurriculumAtlas';
import { TopicView } from './components/TopicView';
import { SearchModal } from './components/SearchModal';

function parseTopicFromHash(): string | null {
  const hash = window.location.hash;
  if (hash.startsWith('#/topic/')) {
    const id = hash.slice('#/topic/'.length);
    if (TOPIC_MAP[id]) return id;
  }
  return null;
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('animatedpyspark_theme_v2');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [activeTopicId, setActiveTopicId] = useState<string | null>(() =>
    parseTopicFromHash()
  );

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
      setActiveTopicId(parseTopicFromHash());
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
          setActiveTopicId(next.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (e.key === '[' && idx > 0) {
          const prev = TOPICS[idx - 1];
          window.location.hash = `#/topic/${prev.id}`;
          setActiveTopicId(prev.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTopicId]);

  const selectTopic = useCallback((topicId: string) => {
    window.location.hash = `#/topic/${topicId}`;
    setActiveTopicId(topicId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback(() => {
    window.location.hash = '#/';
    setActiveTopicId(null);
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
        isHome={activeTopic === null}
      />

      <div className="mx-auto flex max-w-[1600px]">
        <Sidebar
          tracks={TRACKS}
          topics={TOPICS}
          activeTopicId={activeTopic?.id ?? null}
          completedIds={completedIds}
          onSelectTopic={selectTopic}
          onGoHome={goHome}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-6xl">
            {activeTopic && activeTrack ? (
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
      />
    </div>
  );
}

export default App;
