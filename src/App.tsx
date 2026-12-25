import React, { useEffect, useMemo, useState } from 'react';
import type {
  AiCritiqueResult,
  AppSettings,
  AppView,
  InterviewTrack,
  Question,
  SessionRecord,
} from './types/session';
import { DEFAULT_QUESTIONS } from './data/questions';
import { createDemoSessions } from './data/demoSessions';
import {
  calculateStreakDays,
  loadCustomQuestions,
  loadSessions,
  loadSettings,
  saveCustomQuestions,
  saveSessions,
  saveSettings,
} from './engine/storage';
import { Navbar } from './components/Navbar';
import { SetupView } from './components/SetupView';
import { SessionStudio } from './components/SessionStudio';
import { SessionReport } from './components/SessionReport';
import { QuestionBankView } from './components/QuestionBankView';
import { HistoryView } from './components/HistoryView';
import { DrillsView } from './components/DrillsView';
import { SettingsModal } from './components/SettingsModal';

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [customQuestions, setCustomQuestions] = useState<Question[]>(() => loadCustomQuestions());
  const demoSessions = useMemo(() => createDemoSessions(), []);
  const [activeView, setActiveView] = useState<AppView>('setup');
  const [selectedQuestion, setSelectedQuestion] = useState<Question>(DEFAULT_QUESTIONS[0]);
  const [activeReport, setActiveReport] = useState<SessionRecord | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const allQuestions = useMemo(
    () => [...customQuestions, ...DEFAULT_QUESTIONS],
    [customQuestions]
  );

  const streakDays = useMemo(() => calculateStreakDays(sessions), [sessions]);

  // Apply dark/light theme class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    handleSaveSettings({ ...settings, ...patch });
  };

  const handleToggleTheme = () => {
    handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const handleAddCustomQuestion = (prompt: string, track: InterviewTrack, focusTag: string) => {
    const newQ: Question = {
      id: `custom-${Date.now()}`,
      track,
      difficulty: 'Intermediate',
      prompt,
      focusTag,
      targetSeconds: 105,
      starExpected: track === 'behavioral',
      tips: [
        'Anchor your opening statement clearly within the first 15 seconds.',
        'Keep vocal energy aligned with key impact verbs and land metrics with downward pitch.',
        'Swap nervous fillers for composed 0.8s silent pauses.',
      ],
      isCustom: true,
    };
    const next = [newQ, ...customQuestions];
    setCustomQuestions(next);
    saveCustomQuestions(next);
    setSelectedQuestion(newQ);
  };

  const handleDeleteCustomQuestion = (id: string) => {
    const next = customQuestions.filter((q) => q.id !== id);
    setCustomQuestions(next);
    saveCustomQuestions(next);
    if (selectedQuestion.id === id) {
      setSelectedQuestion(DEFAULT_QUESTIONS[0]);
    }
  };

  const handleSessionComplete = (record: SessionRecord, audioUrl: string | null) => {
    if (activeAudioUrl && activeAudioUrl !== audioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
    }
    const next = [record, ...sessions];
    setSessions(next);
    saveSessions(next);
    setActiveReport(record);
    setActiveAudioUrl(audioUrl);
    setActiveView('report');
  };

  const handleOpenReport = (session: SessionRecord) => {
    if (session.id !== activeReport?.id && activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
      setActiveAudioUrl(null);
    }
    setActiveReport(session);
    setActiveView('report');
  };

  const handleDeleteSession = (id: string) => {
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    saveSessions(next);
  };

  const handleClearHistory = () => {
    setSessions([]);
    saveSessions([]);
  };

  const handleUpdateCritique = (sessionId: string, critique: AiCritiqueResult) => {
    if (activeReport && activeReport.id === sessionId) {
      setActiveReport({ ...activeReport, aiCritique: critique });
    }
    const updated = sessions.map((s) => (s.id === sessionId ? { ...s, aiCritique: critique } : s));
    setSessions(updated);
    saveSessions(updated);
  };

  const handlePracticeQuestion = (q: Question) => {
    setSelectedQuestion(q);
    setActiveView('studio');
  };

  const handleRetryFromReport = (session: SessionRecord) => {
    setSelectedQuestion(session.question);
    setActiveView('studio');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'report' && !activeReport) {
            setActiveView('history');
          } else {
            setActiveView(view);
          }
        }}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        streakDays={streakDays}
        sessionCount={sessions.filter((s) => !s.isDemo).length}
        isRecording={activeView === 'studio'}
      />

      <main className="pb-14">
        {activeView === 'setup' && (
          <SetupView
            questions={allQuestions}
            selectedQuestion={selectedQuestion}
            onSelectQuestion={setSelectedQuestion}
            onStartLive={() => setActiveView('studio')}
            onUpdateSettings={handleUpdateSettings}
            settings={settings}
            sessions={sessions}
            demoSessions={demoSessions}
            onOpenReport={handleOpenReport}
            onAddCustomQuestion={handleAddCustomQuestion}
            streakDays={streakDays}
          />
        )}

        {activeView === 'studio' && (
          <SessionStudio
            question={selectedQuestion}
            settings={settings}
            onExit={() => setActiveView('setup')}
            onComplete={handleSessionComplete}
          />
        )}

        {activeView === 'report' && activeReport && (
          <SessionReport
            session={activeReport}
            audioUrl={activeAudioUrl}
            settings={settings}
            onBack={() => setActiveView(activeReport.isDemo ? 'setup' : 'history')}
            onRetryQuestion={handleRetryFromReport}
            onUpdateCritique={handleUpdateCritique}
            onOpenDrills={() => setActiveView('drills')}
          />
        )}

        {activeView === 'questions' && (
          <QuestionBankView
            questions={allQuestions}
            sessions={sessions}
            onPracticeQuestion={handlePracticeQuestion}
            onAddCustomQuestion={handleAddCustomQuestion}
            onDeleteCustomQuestion={handleDeleteCustomQuestion}
          />
        )}

        {activeView === 'drills' && <DrillsView />}

        {activeView === 'history' && (
          <HistoryView
            sessions={sessions}
            demoSessions={demoSessions}
            onOpenReport={handleOpenReport}
            onDeleteSession={handleDeleteSession}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onSave={handleSaveSettings}
        onClose={() => setSettingsOpen(false)}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
};

export default App;
