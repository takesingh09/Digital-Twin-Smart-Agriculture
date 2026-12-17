import React, { useState } from 'react';
import { 
  IndianRupee, 
  TrendingUp, 
  ArrowUpRight, 
  PieChart, 
  Download, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle,
  FileText
} from 'lucide-react';
import { PlotData } from '../types/agritwin';

interface AccountingViewProps {
  plots: PlotData[];
  lang: 'en' | 'hi';
}

export const AccountingView: React.FC<AccountingViewProps> = ({ plots, lang }) => {
  const [downloadMsg, setDownloadMsg] = useState(false);

  const cropFinancials = [
    { crop: 'Paddy (Basmati PB 1121)', acres: 60, costPerAcre: 14500, estRevenue: 2150000, margin: 42 },
    { crop: 'Corn (Maize Hybrid)', acres: 20, costPerAcre: 16200, estRevenue: 580000, margin: 38 },
    { crop: 'Barley (Malting Grade)', acres: 10, costPerAcre: 12000, estRevenue: 280000, margin: 46 },
    { crop: 'Sugarcane (Co 0238)', acres: 10, costPerAcre: 18500, estRevenue: 420000, margin: 35 },
  ];

  const handleDownload = () => {
    setDownloadMsg(true);
    setTimeout(() => setDownloadMsg(false), 3500);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'hi' ? 'खेत लेखांकन व फसल उपज वित्तीय' : 'Farm Accounting & Harvest Financials'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'वर्तमान वास्तविक प्राप्ति ₹ 22,34,875 बनाम अनुमानित लक्षित राजस्व ₹ 32,87,349'
              : 'Direct financial ledger comparing ₹ 22,34,875 actual vs ₹ 32,87,349 projected potential.'}
          </p>
        </div>

        <button
          onClick={handleDownload}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
        >
          <Download size={15} />
          {lang === 'hi' ? 'लेखा रिपोर्ट डाउनलोड करें' : 'Export Ledger (PDF/CSV)'}
        </button>
      </div>

      {downloadMsg && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <span>Financial summary report downloaded for Rajan Farma (Sartanas, Uttarakhand).</span>
          <button onClick={() => setDownloadMsg(false)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Hero Financial KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs uppercase font-extrabold text-slate-500 tracking-wider">
            Current Harvest Actuals
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 tracking-tight">₹ 22,34,875</span>
            <span className="text-xs font-bold text-slate-500">68% Realized</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Invoiced revenues from early paddy cuttings & local grain mandates.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-emerald-300 bg-emerald-50/20 shadow-xs">
          <span className="text-xs uppercase font-extrabold text-emerald-800 tracking-wider flex items-center gap-1">
            <TrendingUp size={14} className="text-emerald-700" />
            Projected Full Harvest Target
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-800 tracking-tight">₹ 32,87,349</span>
            <span className="text-xs font-bold text-emerald-700 flex items-center">
              <ArrowUpRight size={14} /> +47%
            </span>
          </div>
          <p className="text-xs text-emerald-900/80 mt-2">
            Model forward projection contingent on mitigating Plot A stem borer risk.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs uppercase font-extrabold text-slate-500 tracking-wider">
            Total Operational Input Costs
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 tracking-tight">₹ 14,82,400</span>
            <span className="text-xs font-bold text-slate-500">120 ac basis</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Water, solar electricity, bio-agents, drone surveys, and field wages.
          </p>
        </div>
      </div>

      {/* Crop Profitability Breakdown Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <h3 className="font-bold text-slate-900 text-base mb-4">
          Crop Economics & Gross Margin per Acre
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="pb-3 font-semibold">Crop & Variety</th>
                <th className="pb-3 font-semibold">Dedicated Area</th>
                <th className="pb-3 font-semibold">Cost / Acre</th>
                <th className="pb-3 font-semibold">Total Input Cost</th>
                <th className="pb-3 font-semibold">Gross Projected Revenue</th>
                <th className="pb-3 font-semibold">Expected Net Profit</th>
                <th className="pb-3 font-semibold text-right">Margin (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cropFinancials.map((cf) => {
                const totalCost = cf.acres * cf.costPerAcre;
                const netProfit = cf.estRevenue - totalCost;
                return (
                  <tr key={cf.crop} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 font-bold text-slate-900">{cf.crop}</td>
                    <td className="py-3.5 font-semibold text-slate-700">{cf.acres} ac</td>
                    <td className="py-3.5 font-mono text-slate-700">₹{cf.costPerAcre.toLocaleString()}</td>
                    <td className="py-3.5 font-mono text-slate-700">₹{totalCost.toLocaleString()}</td>
                    <td className="py-3.5 font-mono font-bold text-slate-900">₹{cf.estRevenue.toLocaleString()}</td>
                    <td className="py-3.5 font-mono font-bold text-emerald-700">₹{netProfit.toLocaleString()}</td>
                    <td className="py-3.5 text-right">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                        {cf.margin}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
