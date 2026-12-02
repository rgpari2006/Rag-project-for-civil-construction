import React, { useState } from 'react';
import {
  ShieldAlert,
  HardHat,
  AlertTriangle,
  Zap,
  PhoneCall,
  CheckCircle,
  BookOpen,
} from 'lucide-react';
import { askQuestion } from '../services/api';

export const SafetyGuidelines: React.FC = () => {
  const [ragNote, setRagNote] = useState<string | null>(null);

  const safetySections = [
    {
      title: '1. Personal Protective Equipment (PPE)',
      icon: HardHat,
      rules: [
        'Safety helmets, steel-toe boots, and high-visibility vests worn by all personnel and visitors on site.',
        'Eye/face protection and ear protection during cutting, welding, chipping, or grinding.',
        'Protective gloves and respiratory masks during cement handling or dusty demolition.',
      ],
    },
    {
      title: '2. Working at Heights & Scaffolding',
      icon: ShieldAlert,
      rules: [
        'Full-body safety harness anchored to an independent lifeline when working at elevated heights.',
        'Scaffolding erected on firm base plates with proper bracing, guardrails, and toe boards.',
        'Inspect ladders, platforms, and scaffolds prior to daily shift use.',
      ],
    },
    {
      title: '3. Excavation, Concrete Work & Scaffolding',
      icon: AlertTriangle,
      rules: [
        'Deep trenches protected with shoring, benching, or sloping to prevent soil collapse.',
        'Excavated earth stacked safely back from trench edges; continuous dewatering in high water-table areas.',
        'Formwork props and bracing checked before and during concrete pours.',
      ],
    },
    {
      title: '4. Electrical Safety & Emergency Response',
      icon: Zap,
      rules: [
        'RCCB/ELCB protection on temporary site distribution panels and waterproof industrial sockets.',
        'Elevated or armoured routing for temporary site power cables.',
        'First-aid kit, fire extinguishers, and emergency contact chart visibly posted at site office.',
      ],
    },
  ];

  const handleCheckIndexedSafety = async () => {
    try {
      setRagNote('Querying indexed safety documents...');
      const resp = await askQuestion('Construction site safety PPE, scaffolding, and excavation requirements', undefined, 'en');
      setRagNote(resp.content);
    } catch (err: any) {
      setRagNote(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-orange-600" />
            <span>Construction Site Safety Guidelines</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            General reference – not a substitute for a site-specific plan or legal requirements.
          </p>
        </div>

        <button
          onClick={handleCheckIndexedSafety}
          className="px-3 py-2 border border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-orange-50 dark:hover:bg-orange-950/40"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Check Indexed Safety Docs
        </button>
      </div>

      {ragNote && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs whitespace-pre-wrap">
          {ragNote}
        </div>
      )}

      {/* Emergency Contact Card */}
      <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-4 text-xs text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2">
          <PhoneCall className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <div className="font-bold">Tamil Nadu Emergency Helpline Numbers</div>
            <div className="text-[11px] text-rose-700 dark:text-rose-300">
              Ambulance: <strong>108</strong> • Fire & Rescue: <strong>101</strong> • Police: <strong>100</strong> • Disaster Management: <strong>1077</strong>
            </div>
          </div>
        </div>
        <span className="text-[10px] bg-rose-200/60 dark:bg-rose-900/60 px-2 py-0.5 rounded font-bold">
          Emergency Ready
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {safetySections.map((sec, idx) => {
          const Icon = sec.icon;
          return (
            <div
              key={idx}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                <Icon className="w-4 h-4 text-orange-600 shrink-0" />
                <span>{sec.title}</span>
              </div>

              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {sec.rules.map((rule, rIdx) => (
                  <li key={rIdx} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="text-center text-[11px] text-slate-400 pt-2">
        General reference – not a substitute for a site-specific safety plan or statutory BOCW legal requirements.
      </div>
    </div>
  );
};
