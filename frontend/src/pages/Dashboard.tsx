import React, { useEffect, useState } from 'react';
import {
  FileText,
  Layers,
  MessageSquare,
  CheckCircle,
  FolderOpen,
  ArrowRight,
  ShieldCheck,
  Building,
  Clock,
} from 'lucide-react';
import { fetchDashboardStats, fetchHealth } from '../services/api';
import type { HealthResponse } from '../types';

interface DashboardProps {
  onNavigate: (tab: string) => void;
  language: 'en' | 'ta';
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, language }) => {
  const [stats, setStats] = useState<any>({
    total_documents: 0,
    indexed_documents: 0,
    demo_documents: 0,
    real_documents: 0,
    total_chunks: 0,
    questions_answered: 0,
    categories: [],
    recent_conversations: [],
  });
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    async function loadData() {
      const [statsData, healthData] = await Promise.all([
        fetchDashboardStats().catch(() => null),
        fetchHealth().catch(() => null),
      ]);
      if (statsData) setStats(statsData);
      if (healthData) setHealth(healthData);
    }
    loadData();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded-xl p-6 text-white shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500/20 text-orange-400 border border-orange-500/30 mb-3">
            <Building className="w-3.5 h-3.5" />
            Tamil Nadu Construction Intelligence
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {language === 'ta' ? 'வணக்கம்! பில்ட்வைஸ் AI' : 'Welcome to BuildWise AI'}
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            {language === 'ta'
              ? 'தமிழ்நாடு மற்றும் இந்திய சிவில் இன்ஜினியரிங் நடைமுறைகளுக்கான சான்றளிக்கப்பட்ட RAG அறிவுத்தளம்.'
              : 'Smarter Construction. Reliable Knowledge. Safer Buildings. Built for Tamil Nadu site engineers, students, architects, and homeowners.'}
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-sm font-semibold transition shadow-sm"
            >
              <MessageSquare className="w-4 h-4" />
              {language === 'ta' ? 'கேள்வி கேட்கவும்' : 'Ask Assistant'}
            </button>
            <button
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-sm font-semibold transition"
            >
              <FolderOpen className="w-4 h-4" />
              {language === 'ta' ? 'ஆவண நூலகம்' : 'Document Library'}
            </button>
          </div>
        </div>
      </div>

      {/* Honest Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>{language === 'ta' ? 'பதிவேற்றப்பட்ட ஆவணங்கள்' : 'Indexed Documents'}</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.indexed_documents}
            <span className="text-xs font-normal text-slate-500 ml-2">/ {stats.total_documents} total</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-2">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{stats.real_documents || 0} Real</span>
            <span>•</span>
            <span className="text-amber-600 dark:text-amber-400 font-medium">{stats.demo_documents || 0} Demo</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>{language === 'ta' ? 'அறிவுத் துண்டுகள்' : 'Knowledge Chunks'}</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.total_chunks}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Vectorized in ChromaDB
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>{language === 'ta' ? 'பதிலளிக்கப்பட்ட கேள்விகள்' : 'Questions Answered'}</span>
            <MessageSquare className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.questions_answered}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {stats.total_conversations || 0} conversations
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>{language === 'ta' ? 'அமைப்பு நிலை' : 'System Status'}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-lg font-bold flex items-center gap-2">
            <span className={`inline-block w-2.5 h-2.5 rounded-full ${
              health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'
            }`} />
            <span className="capitalize text-slate-900 dark:text-white">
              {health?.status || 'Checking...'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            {health?.components?.llm?.status === 'ok' ? 'LLM Configured' : 'API Key missing'}
          </div>
        </div>
      </div>

      {/* System Component Health Status Details */}
      {health && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            Backend Component Verification (/health)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(health.components).map(([key, comp]) => (
              <div
                key={key}
                className="p-3 rounded-lg border border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/30 flex items-start gap-3"
              >
                <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                  comp.status === 'ok' ? 'bg-emerald-500' : comp.status === 'warning' ? 'bg-amber-500' : 'bg-rose-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold capitalize text-slate-800 dark:text-slate-200">
                    {key.replace('_', ' ')}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5" title={comp.message}>
                    {comp.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories, Recent Conversations & Quick Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              {language === 'ta' ? 'அங்கீகரிக்கப்பட்ட பிரிவுகள்' : 'Categories'}
            </h2>
            <button
              onClick={() => onNavigate('documents')}
              className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.categories && stats.categories.length > 0 ? (
            <div className="space-y-2">
              {stats.categories.map((c: any) => (
                <div key={c.name} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate pr-2">{c.name}</span>
                  <span className="text-xs font-bold text-orange-600 bg-orange-100 dark:bg-orange-950/60 dark:text-orange-400 px-2 py-0.5 rounded-full">{c.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs">
              <FolderOpen className="w-7 h-7 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              Knowledge base is currently empty.
            </div>
          )}
        </div>

        {/* Recent Conversations */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Recent Conversations
            </h2>
            <button
              onClick={() => onNavigate('chat')}
              className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
            >
              Open Chat <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recent_conversations && stats.recent_conversations.length > 0 ? (
            <div className="space-y-2">
              {stats.recent_conversations.map((rc: any) => (
                <div
                  key={rc.id}
                  onClick={() => onNavigate('chat')}
                  className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-700 hover:border-orange-300 cursor-pointer bg-slate-50 dark:bg-slate-900/40 transition"
                >
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{rc.title}</div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{rc.message_count} messages</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs">
              <MessageSquare className="w-7 h-7 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              No conversations recorded yet.
            </div>
          )}
        </div>

        {/* Quick Tools */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">
              {language === 'ta' ? 'விரைவு கருவிகள்' : 'Engineering Tools'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Deterministic calculations, rate library & milestone planning.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => onNavigate('calculators')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>Quantity Calculators</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('estimator')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>Cost Estimator & BOQ</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('planner')}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>Project Planner & Gantt</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px] text-slate-400">
            Estimates only. Consult a qualified engineer for structural design.
          </div>
        </div>
      </div>
    </div>
  );
};
