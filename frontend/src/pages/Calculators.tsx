import React, { useState } from 'react';
import {
  Calculator,
  Layers,
  Box,
  PaintBucket,
  Scale,
  AlertTriangle,
  Info,
  CheckCircle,
} from 'lucide-react';
import {
  calculateConcrete,
  calculateBrickwork,
  calculatePlastering,
  calculateSteel,
} from '../services/api';
import {
  ConcreteResult,
  BrickworkResult,
  PlasteringResult,
  SteelResult,
} from '../types';

export const Calculators: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'concrete' | 'brickwork' | 'plastering' | 'steel'>('concrete');

  // Concrete state
  const [cLength, setCLength] = useState(5.0);
  const [cWidth, setCWidth] = useState(4.0);
  const [cHeight, setCHeight] = useState(0.15);
  const [cCount, setCCount] = useState(1);
  const [cDryFactor, setCDryFactor] = useState(1.54);
  const [cMixRatio, setCMixRatio] = useState('1:1.5:3');
  const [cResult, setCResult] = useState<ConcreteResult | null>(null);

  // Brickwork state
  const [bLength, setBLength] = useState(10.0);
  const [bHeight, setBHeight] = useState(3.0);
  const [bThickness, setBThickness] = useState(0.23);
  const [bWastage, setBWastage] = useState(5.0);
  const [bOpeningsArea, setBOpeningsArea] = useState(2.0); // m2
  const [bResult, setBResult] = useState<BrickworkResult | null>(null);

  // Plastering state
  const [pArea, setPArea] = useState(50.0);
  const [pOpenings, setPOpenings] = useState(4.0);
  const [pThickness, setPThickness] = useState(12.0);
  const [pMixRatio, setPMixRatio] = useState('1:6');
  const [pWastage, setPWastage] = useState(5.0);
  const [pResult, setPResult] = useState<PlasteringResult | null>(null);

  // Steel state
  const [sDiameter, setSDiameter] = useState(12.0);
  const [sLength, setSLength] = useState(12.0);
  const [sQuantity, setSQuantity] = useState(10);
  const [sResult, setSResult] = useState<SteelResult | null>(null);

  const handleConcrete = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await calculateConcrete({
        length: Number(cLength),
        width: Number(cWidth),
        height: Number(cHeight),
        count: Number(cCount),
        dry_volume_factor: Number(cDryFactor),
        mix_ratio: cMixRatio.trim() || undefined,
      });
      setCResult(res);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleBrickwork = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await calculateBrickwork({
        wall_length: Number(bLength),
        wall_height: Number(bHeight),
        wall_thickness: Number(bThickness),
        openings: bOpeningsArea > 0 ? [{ width: bOpeningsArea, height: 1.0 }] : [],
        brick_length: 0.19,
        brick_width: 0.09,
        brick_height: 0.09,
        mortar_joint: 0.01,
        wastage_percent: Number(bWastage),
      });
      setBResult(res);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handlePlastering = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await calculatePlastering({
        area_m2: Number(pArea),
        openings_area_m2: Number(pOpenings),
        thickness_mm: Number(pThickness),
        mix_ratio: pMixRatio,
        wastage_percent: Number(pWastage),
      });
      setPResult(res);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSteel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await calculateSteel({
        diameter_mm: Number(sDiameter),
        length_m: Number(sLength),
        quantity: Number(sQuantity),
      });
      setSResult(res);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calculator className="w-5 h-5 text-orange-600" />
          <span>Construction Quantity Calculators</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Deterministic civil engineering calculations (never generated via LLM). Formulas, inputs, and assumptions are fully visible.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('concrete')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'concrete'
              ? 'bg-orange-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          Concrete Volume & Mix
        </button>

        <button
          onClick={() => setActiveTab('brickwork')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'brickwork'
              ? 'bg-orange-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Brickwork & Mortar
        </button>

        <button
          onClick={() => setActiveTab('plastering')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'plastering'
              ? 'bg-orange-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <PaintBucket className="w-3.5 h-3.5" />
          Plastering
        </button>

        <button
          onClick={() => setActiveTab('steel')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'steel'
              ? 'bg-orange-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          Steel Rebar (d²/162)
        </button>
      </div>

      {/* Concrete Tab */}
      {activeTab === 'concrete' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Concrete Volume Inputs
            </h2>
            <form onSubmit={handleConcrete} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Length (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cLength}
                    onChange={(e) => setCLength(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Width (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cWidth}
                    onChange={(e) => setCWidth(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Thickness / Depth (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cHeight}
                    onChange={(e) => setCHeight(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Count (identical members)
                  </label>
                  <input
                    type="number"
                    value={cCount}
                    onChange={(e) => setCCount(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dry Volume Factor
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cDryFactor}
                    onChange={(e) => setCDryFactor(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    title="User-adjustable factor accounting for void filling and compaction"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nominal Mix (C:S:A)
                  </label>
                  <input
                    type="text"
                    value={cMixRatio}
                    onChange={(e) => setCMixRatio(e.target.value)}
                    placeholder="e.g. 1:1.5:3"
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold transition"
              >
                Calculate Concrete Volume
              </button>
            </form>
          </div>

          {/* Results */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Calculation Output & Verification
            </h2>

            {cResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Wet Volume</span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {cResult.wet_volume_m3} m³
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Dry Volume (×{cDryFactor})</span>
                    <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
                      {cResult.dry_volume_m3} m³
                    </div>
                  </div>
                </div>

                {cResult.materials && (
                  <div className="p-3.5 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/40 rounded-lg">
                    <div className="text-xs font-bold text-orange-900 dark:text-orange-200 mb-2">
                      Material Breakdown (Nominal Mix Assumption)
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500">Cement</span>
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {cResult.materials.cement_bags_50kg} bags
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Sand</span>
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {cResult.materials.sand_m3} m³
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Aggregate</span>
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {cResult.materials.aggregate_m3} m³
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-600 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-900 p-2.5 rounded-lg whitespace-pre-wrap">
                  {cResult.formula}
                </div>

                {cResult.warnings.map((w, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Enter dimensions and submit to view exact volume and materials.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Brickwork Tab */}
      {activeTab === 'brickwork' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Brickwork Wall Inputs
            </h2>
            <form onSubmit={handleBrickwork} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Wall Length (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={bLength}
                    onChange={(e) => setBLength(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Wall Height (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={bHeight}
                    onChange={(e) => setBHeight(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Wall Thickness (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={bThickness}
                    onChange={(e) => setBThickness(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    title="e.g. 0.23 for 9-inch wall or 0.115 for 4.5-inch partition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Openings Deductions (m²)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={bOpeningsArea}
                    onChange={(e) => setBOpeningsArea(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    placeholder="Doors + Windows area"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Wastage Allowance (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bWastage}
                  onChange={(e) => setBWastage(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold transition"
              >
                Calculate Brickwork
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Brickwork Quantities
            </h2>
            {bResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Estimated Bricks</span>
                    <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                      {bResult.num_bricks} nos
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Net Masonry Volume</span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {bResult.net_volume_m3} m³
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                  <span className="text-[11px] text-slate-500">Estimated Mortar Volume</span>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {bResult.mortar_volume_m3} m³
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-900 p-2.5 rounded-lg whitespace-pre-wrap">
                  {bResult.formula}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Enter wall parameters to calculate brick numbers and mortar requirement.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plastering Tab */}
      {activeTab === 'plastering' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Plastering Area Inputs
            </h2>
            <form onSubmit={handlePlastering} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gross Area (m²)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={pArea}
                    onChange={(e) => setPArea(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Openings (m²)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={pOpenings}
                    onChange={(e) => setPOpenings(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Thickness (mm)
                  </label>
                  <input
                    type="number"
                    value={pThickness}
                    onChange={(e) => setPThickness(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    title="Standard internal: 12 mm; external: 15-20 mm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cement:Sand Ratio
                  </label>
                  <input
                    type="text"
                    value={pMixRatio}
                    onChange={(e) => setPMixRatio(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold transition"
              >
                Calculate Plaster
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Plaster Materials
            </h2>
            {pResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Cement Bags</span>
                    <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                      {pResult.cement_bags} bags
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Sand Volume</span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {pResult.sand_m3} m³
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-900 p-2.5 rounded-lg whitespace-pre-wrap">
                  {pResult.formula}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Enter plaster area to estimate cement and sand requirements.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Steel Tab */}
      {activeTab === 'steel' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Steel Rebar Inputs (d²/162)
            </h2>
            <form onSubmit={handleSteel} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bar Diameter (mm)
                </label>
                <select
                  value={sDiameter}
                  onChange={(e) => setSDiameter(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                >
                  {[6, 8, 10, 12, 16, 20, 25, 32].map((d) => (
                    <option key={d} value={d}>
                      {d} mm diameter
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Length per Bar (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={sLength}
                  onChange={(e) => setSLength(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Number of Bars
                </label>
                <input
                  type="number"
                  value={sQuantity}
                  onChange={(e) => setSQuantity(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold transition"
              >
                Calculate Steel Weight
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Steel Weight Output
            </h2>
            {sResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Weight per Metre</span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {sResult.weight_per_metre_kg} kg/m
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <span className="text-[11px] text-slate-500">Total Steel Weight</span>
                    <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                      {sResult.total_weight_kg} kg
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-900 p-2.5 rounded-lg whitespace-pre-wrap">
                  {sResult.formula}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Select bar diameter and length to calculate steel reinforcement weight.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
