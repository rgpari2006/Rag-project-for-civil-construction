import React from 'react';
import {
  Settings,
  Key,
  Languages,
  Palette,
  Server,
  ShieldCheck,
} from 'lucide-react';

interface SettingsPageProps {
  language: 'en' | 'ta';
  onToggleLanguage: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  adminKey: string;
  onUpdateAdminKey: (key: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  language,
  onToggleLanguage,
  darkMode,
  onToggleDarkMode,
  adminKey,
  onUpdateAdminKey,
}) => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-orange-600" />
          <span>System Settings & Preferences</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure interface language, admin credentials, and view system endpoints.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          Admin Authentication
        </h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Admin API Key (X-Admin-Key)
          </label>
          <div className="flex gap-2">
            <input
              type="password"
              value={adminKey}
              onChange={(e) => onUpdateAdminKey(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              placeholder="Enter ADMIN_API_KEY from .env"
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Required for document upload, deletion, and index management. Default: <code>buildwise_admin_secret_key_2025</code>
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Interface Language</div>
            <div className="text-[11px] text-slate-500">Toggle between English and தமிழ் (Tamil)</div>
          </div>
          <button
            onClick={onToggleLanguage}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold"
          >
            Current: {language === 'en' ? 'English' : 'தமிழ்'}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Appearance / Theme</div>
            <div className="text-[11px] text-slate-500">Toggle dark mode or light SaaS palette</div>
          </div>
          <button
            onClick={onToggleDarkMode}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold"
          >
            Current: {darkMode ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </div>

      {/* Deployment & Architecture Specs */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <Server className="w-4 h-4 text-emerald-600" />
          Configured Stack & Architecture
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">Embedding:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">BAAI/bge-m3 / all-MiniLM</div>
          </div>
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">Vector Store:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">ChromaDB (Persistent)</div>
          </div>
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">LLM Provider:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Google Gemini (2.0-flash)</div>
          </div>
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">Metadata DB:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">SQLite (SQLAlchemy)</div>
          </div>
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">Target Deploy:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Vercel + Render/Railway</div>
          </div>
          <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
            <span className="text-slate-400">API Port:</span>
            <div className="font-semibold text-slate-800 dark:text-slate-200">FastAPI :8000</div>
          </div>
        </div>
      </div>
    </div>
  );
};
