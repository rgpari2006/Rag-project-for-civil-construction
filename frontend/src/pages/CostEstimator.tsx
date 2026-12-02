import React, { useState, useEffect } from 'react';
import {
  Coins,
  Plus,
  Trash2,
  Download,
  Upload,
} from 'lucide-react';
import {
  fetchRates,
  addRate,
  deleteRate,
  importRatesCsv,
  calculateCostEstimate,
} from '../services/api';

export const CostEstimator: React.FC = () => {
  const [rates, setRates] = useState<any[]>([]);
  const [estimateItems, setEstimateItems] = useState<any[]>([]);
  const [contingency, setContingency] = useState(5.0);
  const [summary, setSummary] = useState<any>(null);

  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('material');
  const [newItemUnit, setNewItemUnit] = useState('per bag');
  const [newItemRate, setNewItemRate] = useState(380);
  const [newItemLocation, setNewItemLocation] = useState('Chennai');
  const [newItemSource, setNewItemSource] = useState('User-entered (indicative)');
  const [newItemOfficial, setNewItemOfficial] = useState<'user' | 'official'>('user');

  useEffect(() => {
    loadRates();
  }, []);

  const loadRates = async () => {
    try {
      const res = await fetchRates();
      setRates(res || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddRateToLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addRate({
        name: newItemName,
        category: newItemCategory,
        unit: newItemUnit,
        rate: Number(newItemRate),
        location: newItemLocation || 'Chennai',
        source: newItemOfficial === 'user' ? `User-entered (indicative) — ${newItemSource}` : newItemSource,
        applicable_year: new Date().getFullYear().toString(),
        last_verified_date: new Date().toISOString().slice(0, 10),
        is_official: newItemOfficial,
      });
      setNewItemName('');
      loadRates();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await importRatesCsv(file);
      alert(res.message);
      loadRates();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteRate = async (id: string) => {
    try {
      await deleteRate(id);
      loadRates();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddItemToEstimate = (rateObj: any) => {
    setEstimateItems((prev) => [
      ...prev,
      {
        name: rateObj.name,
        category: rateObj.category,
        unit: rateObj.unit,
        rate: rateObj.rate,
        quantity: 1,
        source: rateObj.source,
        is_official: rateObj.is_official,
      },
    ]);
  };

  const handleUpdateQty = (index: number, qty: number) => {
    setEstimateItems((prev) => {
      const updated = [...prev];
      updated[index].quantity = qty;
      return updated;
    });
  };

  const handleRemoveEstimateItem = (index: number) => {
    setEstimateItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCalculateEstimate = async () => {
    if (estimateItems.length === 0) return;
    try {
      const res = await calculateCostEstimate(estimateItems, Number(contingency));
      setSummary(res);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExportEstimate = () => {
    if (!summary) return;
    const rows = [
      ['Item', 'Category', 'Unit', 'Rate (INR)', 'Quantity', 'Amount (INR)', 'Source'],
      ...summary.detailed_lines.map((l: any) => [
        l.name, l.category, l.unit, l.rate, l.quantity, l.amount, l.source,
      ]),
      ['Subtotal', '', '', '', '', summary.subtotal, ''],
      [`Contingency (${summary.contingency_percent}%)`, '', '', '', '', summary.contingency_amount, ''],
      ['Grand Total', '', '', '', '', summary.grand_total, ''],
    ];
    const csv = rows.map((r) => r.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BuildWise_Cost_Estimate_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-orange-600" />
            <span>Construction Cost Estimator & Rate Library</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Material, labour, equipment, transport & contingency breakdown. Shipped empty — never uses invented rates.
          </p>
        </div>

        <label className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer flex items-center gap-1.5">
          <Upload className="w-3.5 h-3.5 text-orange-600" />
          <span>Import Rates CSV</span>
          <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rate Library */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">
            Rate Library ({rates.length})
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Official SOR rates are visually distinguished from <em>User-entered (indicative)</em> rates.
          </p>

          <form onSubmit={handleAddRateToLibrary} className="space-y-2.5 mb-5 pb-4 border-b border-slate-100 dark:border-slate-700">
            <input
              type="text"
              placeholder="Item name (e.g. 53 Grade OPC Cement)"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newItemCategory}
                onChange={(e) => setNewItemCategory(e.target.value)}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="material">Material</option>
                <option value="labour">Labour</option>
                <option value="equipment">Equipment</option>
                <option value="transport">Transport</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                placeholder="Unit (per bag, per day)"
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value)}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Rate (₹)"
                value={newItemRate}
                onChange={(e) => setNewItemRate(Number(e.target.value))}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
              <input
                type="text"
                placeholder="Location"
                value={newItemLocation}
                onChange={(e) => setNewItemLocation(e.target.value)}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newItemOfficial}
                onChange={(e) => setNewItemOfficial(e.target.value as 'user' | 'official')}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="user">User-entered (indicative)</option>
                <option value="official">Official SOR Reference</option>
              </select>
              <input
                type="text"
                placeholder="Source reference"
                value={newItemSource}
                onChange={(e) => setNewItemSource(e.target.value)}
                className="text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to Rate Library
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {rates.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Rate library is empty. Add rates above or import a CSV file.
              </div>
            ) : (
              rates.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-900/40 flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                      <span>{r.name}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                        r.is_official === 'official'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}>
                        {r.is_official === 'official' ? 'Official' : 'Indicative'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      ₹{r.rate} / {r.unit} • {r.location} • {r.source}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleAddItemToEstimate(r)}
                      className="p-1 rounded bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300"
                      title="Add to current estimate"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteRate(r.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Delete rate"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Estimate Builder */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Current Bill of Quantities (BOQ) Estimate
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Contingency:</span>
                <input
                  type="number"
                  value={contingency}
                  onChange={(e) => setContingency(Number(e.target.value))}
                  className="w-16 text-xs p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center"
                />
                <span className="text-xs text-slate-500">%</span>
              </div>
            </div>

            <div className="overflow-x-auto max-h-72 overflow-y-auto mb-4">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-2">Item Description</th>
                    <th className="p-2">Rate (₹)</th>
                    <th className="p-2">Qty</th>
                    <th className="p-2">Amount (₹)</th>
                    <th className="p-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {estimateItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400">
                        No items added yet. Click (+) on any rate item from the library to populate.
                      </td>
                    </tr>
                  ) : (
                    estimateItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-2 font-medium text-slate-900 dark:text-white">
                          <div>{item.name}</div>
                          <span className="text-[10px] text-slate-400">{item.source}</span>
                        </td>
                        <td className="p-2 text-slate-600 dark:text-slate-300">
                          ₹{item.rate} / {item.unit}
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={item.quantity}
                            onChange={(e) => handleUpdateQty(idx, Number(e.target.value))}
                            className="w-16 p-1 rounded border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-900"
                          />
                        </td>
                        <td className="p-2 font-bold text-slate-900 dark:text-white">
                          ₹{(item.rate * item.quantity).toLocaleString()}
                        </td>
                        <td className="p-2 text-right">
                          <button
                            onClick={() => handleRemoveEstimateItem(idx)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleCalculateEstimate}
                disabled={estimateItems.length === 0}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold transition"
              >
                Generate Cost Breakdown
              </button>
              {summary && (
                <button
                  onClick={handleExportEstimate}
                  className="px-3 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export BOQ CSV
                </button>
              )}
            </div>
          </div>

          {summary && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900">
                  <span className="text-slate-400">Material:</span>
                  <div className="font-bold">₹{summary.breakdown.material?.toLocaleString()}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900">
                  <span className="text-slate-400">Labour:</span>
                  <div className="font-bold">₹{summary.breakdown.labour?.toLocaleString()}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900">
                  <span className="text-slate-400">Equipment:</span>
                  <div className="font-bold">₹{summary.breakdown.equipment?.toLocaleString()}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900">
                  <span className="text-slate-400">Transport:</span>
                  <div className="font-bold">₹{summary.breakdown.transport?.toLocaleString()}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900">
                  <span className="text-slate-400">Contingency:</span>
                  <div className="font-bold">₹{summary.contingency_amount?.toLocaleString()}</div>
                </div>
                <div className="p-2 rounded bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                  <span className="text-orange-600 font-semibold">Grand Total:</span>
                  <div className="text-sm font-extrabold text-orange-600 dark:text-orange-400">
                    ₹{summary.grand_total?.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 italic">
                {summary.disclaimer}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
