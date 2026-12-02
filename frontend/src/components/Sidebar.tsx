import React from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  Calculator,
  Coins,
  Calendar,
  CheckSquare,
  ShieldAlert,
  BookOpen,
  Settings,
  HardHat,
  Sun,
  Moon,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  language: 'en' | 'ta';
  onToggleLanguage: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  darkMode,
  onToggleDarkMode,
  language,
  onToggleLanguage,
}) => {
  const menuItems = [
    { id: 'dashboard', label: language === 'ta' ? 'டாஷ்போர்டு' : 'Dashboard', icon: LayoutDashboard },
    { id: 'chat', label: language === 'ta' ? 'AI உதவியாளர்' : 'AI Assistant', icon: MessageSquare },
    { id: 'documents', label: language === 'ta' ? 'ஆவண நூலகம்' : 'Document Library', icon: FileText },
    { id: 'calculators', label: language === 'ta' ? 'கணிப்பான்' : 'Quantity Calculator', icon: Calculator },
    { id: 'estimator', label: language === 'ta' ? 'மதிப்பீடு' : 'Cost Estimator', icon: Coins },
    { id: 'planner', label: language === 'ta' ? 'திட்டமிடல்' : 'Project Planner', icon: Calendar },
    { id: 'quality', label: language === 'ta' ? 'தரக் கட்டுப்பாடு' : 'Quality Control', icon: CheckSquare },
    { id: 'safety', label: language === 'ta' ? 'பாதுகாப்பு' : 'Safety Guidelines', icon: ShieldAlert },
    { id: 'standards', label: language === 'ta' ? 'விதிகள் & தரநிலைகள்' : 'Standards & Rules', icon: BookOpen },
    { id: 'settings', label: language === 'ta' ? 'அமைப்புகள்' : 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-screen border-r border-slate-800 select-none">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onSelectTab('dashboard')}>
          <div className="w-9 h-9 rounded-lg bg-orange-600 flex items-center justify-center text-white shadow-md shadow-orange-900/40">
            <HardHat className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-base tracking-wide flex items-center gap-1.5">
              <span>BuildWise</span>
              <span className="text-xs bg-orange-500/20 text-orange-400 font-semibold px-1.5 py-0.5 rounded border border-orange-500/30">AI</span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium">TN Construction Intel</div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / Quick Toggles */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
        <button
          onClick={onToggleLanguage}
          className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md hover:bg-slate-800 text-slate-300 transition"
          title="Switch Language / மொழியை மாற்றுக"
        >
          <span className="font-semibold text-orange-400">{language === 'en' ? 'EN' : 'தமிழ்'}</span>
          <span className="text-[10px] text-slate-500">{language === 'en' ? '→ தமிழ்' : '→ EN'}</span>
        </button>

        <button
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
};
