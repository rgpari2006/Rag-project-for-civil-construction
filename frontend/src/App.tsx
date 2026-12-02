import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { ChatAssistant } from './pages/ChatAssistant';
import { DocumentLibrary } from './pages/DocumentLibrary';
import { Calculators } from './pages/Calculators';
import { CostEstimator } from './pages/CostEstimator';
import { ProjectPlanner } from './pages/ProjectPlanner';
import { QualityControl } from './pages/QualityControl';
import { SafetyGuidelines } from './pages/SafetyGuidelines';
import { StandardsRegistry } from './pages/StandardsRegistry';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [language, setLanguage] = useState<'en' | 'ta'>('en');
  const [adminKey, setAdminKey] = useState<string>('buildwise_admin_secret_key_2025');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);
  const toggleLanguage = () => setLanguage(language === 'en' ? 'ta' : 'en');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        language={language}
        onToggleLanguage={toggleLanguage}
      />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        {currentTab === 'dashboard' && (
          <Dashboard onNavigate={setCurrentTab} language={language} />
        )}
        {currentTab === 'chat' && (
          <ChatAssistant language={language} onToggleLanguage={toggleLanguage} />
        )}
        {currentTab === 'documents' && (
          <DocumentLibrary language={language} adminKey={adminKey} />
        )}
        {currentTab === 'calculators' && <Calculators />}
        {currentTab === 'estimator' && <CostEstimator />}
        {currentTab === 'planner' && <ProjectPlanner />}
        {currentTab === 'quality' && <QualityControl />}
        {currentTab === 'safety' && <SafetyGuidelines />}
        {currentTab === 'standards' && <StandardsRegistry />}
        {currentTab === 'settings' && (
          <SettingsPage
            language={language}
            onToggleLanguage={toggleLanguage}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            adminKey={adminKey}
            onUpdateAdminKey={setAdminKey}
          />
        )}
      </main>
    </div>
  );
}

export default App;
