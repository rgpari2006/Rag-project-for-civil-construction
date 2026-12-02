import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  AlertTriangle,
  Download,
  CheckCircle2,
  Save,
  BookOpen,
} from 'lucide-react';
import { fetchInspections, saveInspection, askQuestion } from '../services/api';
import type { InspectionReport } from '../types';

export const QualityControl: React.FC = () => {
  const [selectedSection, setSelectedSection] = useState<'concrete' | 'slump' | 'rebar' | 'masonry' | 'waterproofing' | 'material'>('concrete');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [siteName, setSiteName] = useState('Chennai Site - Block A');
  const [inspectorName, setInspectorName] = useState('');
  const [savedReports, setSavedReports] = useState<InspectionReport[]>([]);
  const [ragGuidance, setRagGuidance] = useState<string | null>(null);

  const checklists = {
    concrete: [
      { id: 'c1', text: 'Verify shuttering line, plumb, level, and rigidity of vertical props and bracing.' },
      { id: 'c2', text: 'Confirm cover blocks are placed in position per approved structural drawing.' },
      { id: 'c3', text: 'Clean formwork thoroughly of sawdust, loose tie wires, and debris.' },
      { id: 'c4', text: 'Verify concrete grade / batch slip matches structural design requirement.' },
      { id: 'c5', text: 'Ensure mechanical needle vibrator and standby vibrator are tested on site.' },
      { id: 'c6', text: 'Confirm curing arrangement (ponding / wet hessian) is ready before pour.' },
    ],
    slump: [
      { id: 's1', text: 'Clean and lightly oil the standard slump cone and base plate before sampling.' },
      { id: 's2', text: 'Fill cone in standard equal layers with proper tamping rod compaction.' },
      { id: 's3', text: 'Lift cone vertically and measure slump against project mix specification.' },
      { id: 's4', text: 'Cast labelled concrete test cubes for 7-day and 28-day lab compression testing.' },
    ],
    rebar: [
      { id: 'r1', text: 'Verify bar diameters, spacing, and numbers against approved structural drawing.' },
      { id: 'r2', text: 'Ensure steel bars are free from loose mill scale, oil, grease, or mud.' },
      { id: 'r3', text: 'Check lap lengths, staggered splices, and anchorage hooks.' },
      { id: 'r4', text: 'Verify stirrup spacing and tie wire fastening at intersections.' },
    ],
    masonry: [
      { id: 'm1', text: 'Soak bricks/blocks adequately prior to laying so mortar moisture is not absorbed.' },
      { id: 'm2', text: 'Verify cement-sand mortar batching tray and potable water quality.' },
      { id: 'm3', text: 'Ensure joints are completely filled and frog faces upwards (for clay bricks).' },
      { id: 'm4', text: 'Check plumb, line, and right angles every few courses; limit daily lift height.' },
    ],
    waterproofing: [
      { id: 'w1', text: 'Clean mother slab thoroughly and seal honeycombs/cracks with polymer-modified mortar.' },
      { id: 'w2', text: 'Form proper fillet/coving along wall-to-slab junctions.' },
      { id: 'w3', text: 'Apply waterproofing membrane/coating per manufacturer specification and DFT.' },
      { id: 'w4', text: 'Conduct pond test after curing and inspect soffit underneath for dampness.' },
    ],
    material: [
      { id: 'mat1', text: 'Check cement bags for manufacturing week, batch number, and absence of lumps.' },
      { id: 'mat2', text: 'Inspect fine aggregate (M-sand / river sand) for silt, clay, and organic impurities.' },
      { id: 'mat3', text: 'Check coarse aggregate gradation, flakiness, and cleanliness.' },
      { id: 'mat4', text: 'Verify steel test certificates from manufacturer / NABL lab.' },
    ],
  };

  useEffect(() => {
    fetchInspections('qc').then(setSavedReports).catch(() => {});
  }, []);

  const handleToggle = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveReport = async () => {
    try {
      const items = checklists[selectedSection].map((item) => ({
        id: item.id,
        text: item.text,
        checked: !!checkedItems[item.id],
      }));
      const saved = await saveInspection({
        report_type: 'qc',
        module_name: selectedSection,
        site_name: siteName,
        inspector_name: inspectorName || 'Site Engineer',
        items,
      });
      setSavedReports((prev) => [saved, ...prev]);
      alert('Inspection report saved to SQLite database.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleConsultStandards = async () => {
    try {
      setRagGuidance('Checking indexed official documents...');
      const resp = await askQuestion(
        `Quality checks and acceptance criteria for ${selectedSection} construction work`,
        undefined,
        'en'
      );
      setRagGuidance(resp.content);
    } catch (err: any) {
      setRagGuidance(`Could not query indexed documents: ${err.message}`);
    }
  };

  const handleDownloadReport = () => {
    const activeList = checklists[selectedSection];
    const lines = [
      `BUILDWISE AI - SITE QUALITY CONTROL INSPECTION REPORT`,
      `Site: ${siteName} | Inspector: ${inspectorName || 'N/A'}`,
      `Module: ${selectedSection.toUpperCase()} | Date: ${new Date().toLocaleDateString()}`,
      `Notice: General reference – not a substitute for a site-specific plan or legal requirements`,
      `------------------------------------------------------------`,
      ...activeList.map((item, idx) => {
        const isChecked = checkedItems[item.id] ? '[PASS / VERIFIED]' : '[PENDING]';
        return `${idx + 1}. ${isChecked} ${item.text}`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BuildWise_QC_${selectedSection}_${Date.now()}.txt`;
    a.click();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-orange-600" />
            <span>Site Quality Control Checklists & Inspection Reports</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            General reference – not a substitute for a site-specific plan or legal requirements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleConsultStandards}
            className="px-3 py-2 border border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-orange-50 dark:hover:bg-orange-950/40"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Check Indexed Standards
          </button>
          <button
            onClick={handleDownloadReport}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export TXT
          </button>
        </div>
      </div>

      <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 rounded-xl flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <strong>General Reference Notice:</strong> General reference – not a substitute for a site-specific plan or legal requirements. Exact numeric tolerances must be verified against indexed official standards or approved structural drawings.
        </div>
      </div>

      {ragGuidance && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
          <div className="font-bold text-slate-800 dark:text-slate-200">Indexed Document Lookup:</div>
          <div className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">{ragGuidance}</div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'concrete', label: 'Concrete Checks' },
          { id: 'slump', label: 'Slump & Cube Test' },
          { id: 'rebar', label: 'Reinforcement' },
          { id: 'masonry', label: 'Brickwork' },
          { id: 'waterproofing', label: 'Waterproofing' },
          { id: 'material', label: 'Material Inspection' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedSection(tab.id as any)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              selectedSection === tab.id
                ? 'bg-orange-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Site Details + Checklist */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            placeholder="Site Name"
            className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <input
            type="text"
            value={inspectorName}
            onChange={(e) => setInspectorName(e.target.value)}
            placeholder="Inspector Name"
            className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            onClick={handleSaveReport}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Save Inspection Report
          </button>
        </div>

        <div className="space-y-2.5">
          {checklists[selectedSection].map((item) => {
            const isChecked = !!checkedItems[item.id];
            return (
              <div
                key={item.id}
                onClick={() => handleToggle(item.id)}
                className={`p-3 rounded-lg border cursor-pointer transition flex items-start gap-3 text-xs ${
                  isChecked
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                  isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-400'
                }`}>
                  {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <span className="font-medium">{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Reports History */}
      {savedReports.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Saved Site Inspection Reports ({savedReports.length})
          </h3>
          <div className="space-y-2">
            {savedReports.map((r) => {
              const passed = r.items.filter((i) => i.checked).length;
              return (
                <div key={r.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold">{r.site_name}</span>
                    <span className="text-slate-400 ml-2">({r.module_name.toUpperCase()} • {r.inspector_name})</span>
                  </div>
                  <span className="font-bold text-emerald-600">
                    {passed}/{r.items.length} checked
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
