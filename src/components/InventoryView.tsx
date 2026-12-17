import React, { useState } from 'react';
import { 
  Package, 
  AlertCircle, 
  CheckCircle2, 
  Plus, 
  ArrowDownUp, 
  Truck, 
  Droplet,
  Layers,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { InventoryItem } from '../types/agritwin';
import { initialInventory } from '../data/mockData';

interface InventoryViewProps {
  lang: 'en' | 'hi';
}

export const InventoryView: React.FC<InventoryViewProps> = ({ lang }) => {
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [reorderSuccess, setReorderSuccess] = useState<string | null>(null);

  const categories = ['All', 'Bio-Agent', 'Fertilizer', 'Pesticide', 'Seeds', 'Water'];

  const filteredItems = selectedCategory === 'All'
    ? inventory
    : inventory.filter((item) => item.category === selectedCategory);

  const handleReorder = (item: InventoryItem) => {
    setInventory((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, currentStock: i.currentStock + 50, status: 'optimal' as const }
          : i
      )
    );
    setReorderSuccess(`Dispatch order sent for 50 ${item.unit} of ${item.name}`);
    setTimeout(() => setReorderSuccess(null), 3500);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'hi' ? 'गोदाम व सामग्री इन्वेंट्री (1 एकड़ वेयरहाउस)' : 'Warehouse & Agri-Inputs Inventory (1 ac Warehouse)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'जैव-जीवाणु, उर्वरक, प्रमाणित बीज, पानी का भंडार और कृषि उपकरण'
              : 'Real-time stock monitoring for bio-agents, water reservoirs, fertilizers, seeds, and precision dosing supplies.'}
          </p>
        </div>

        <button
          onClick={() => {
            setReorderSuccess('Inventory audit synchronized with central farm ledger.');
            setTimeout(() => setReorderSuccess(null), 3000);
          }}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
        >
          <Plus size={15} />
          {lang === 'hi' ? 'नया स्टॉक जोड़ें' : 'Audit & Restock'}
        </button>
      </div>

      {reorderSuccess && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <span>{reorderSuccess}</span>
          <button onClick={() => setReorderSuccess(null)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Key Stock Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Water Reservoir</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">85,000 L</span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">85% Full</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-sky-500 h-full rounded-full" style={{ width: '85%' }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Bacterial Inoculants (Plot A)</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">48 L</span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Optimal</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: '75%' }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Soluble NPK 19:19:19</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">650 kg</span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Ready</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-purple-500 h-full rounded-full" style={{ width: '80%' }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-rose-200 bg-rose-50/20 shadow-xs">
          <span className="text-xs text-rose-700 font-medium">Bio-Pesticide (Neem Extract)</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-rose-600">14 L</span>
            <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">Reorder Due</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-rose-500 h-full rounded-full" style={{ width: '28%' }} />
          </div>
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <h3 className="font-bold text-slate-900 text-base mb-4">Farm Input Stock Roster</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="pb-3 font-semibold">Item & Description</th>
                <th className="pb-3 font-semibold">Category</th>
                <th className="pb-3 font-semibold">Current Stock</th>
                <th className="pb-3 font-semibold">Reorder Level</th>
                <th className="pb-3 font-semibold">Unit Cost</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 font-bold text-slate-900">{item.name}</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 font-mono font-bold text-slate-800">
                    {item.currentStock.toLocaleString()} {item.unit}
                  </td>
                  <td className="py-3 font-mono text-slate-500">
                    {item.reorderLevel.toLocaleString()} {item.unit}
                  </td>
                  <td className="py-3 font-mono text-slate-700">₹{item.costPerUnit}</td>
                  <td className="py-3">
                    {item.status === 'optimal' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        OPTIMAL
                      </span>
                    ) : item.status === 'low' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        LOW STOCK
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                        CRITICAL
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleReorder(item)}
                      className="px-2.5 py-1 bg-white border border-slate-300 hover:border-emerald-600 hover:text-emerald-700 text-slate-700 font-bold rounded-lg transition"
                    >
                      Reorder
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
