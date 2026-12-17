import React, { useState } from 'react';
import { 
  Cpu, 
  Check, 
  ShieldCheck, 
  AlertTriangle, 
  Sliders, 
  Radio, 
  Power, 
  Plus, 
  Zap,
  CheckCircle2,
  XCircle,
  HelpCircle
} from 'lucide-react';
import { AutomationRule } from '../types/agritwin';
import { initialAutomationRules } from '../data/mockData';

interface AutomationViewProps {
  lang: 'en' | 'hi';
}

export const AutomationView: React.FC<AutomationViewProps> = ({ lang }) => {
  const [rules, setRules] = useState<AutomationRule[]>(initialAutomationRules);
  const [pendingApproval, setPendingApproval] = useState<string | null>(
    'Solenoid Valve 1: Irrigate Plot A for 40 min based on 48% Soil Moisture'
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Discrete-Time PID Light Controller Parameters (Ojo et al. CEA CDTS Paper)
  const [kp, setKp] = useState(0.85);
  const [ki, setKi] = useState(0.12);
  const [kd, setKd] = useState(0.04);
  const [targetDli, setTargetDli] = useState(11.5); // mol m^-2 day^-1
  const [targetPar, setTargetPar] = useState(500); // µmol m^-2 s^-1

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'active' ? 'paused' : 'active' } : r
      )
    );
  };

  const handleApprove = () => {
    setPendingApproval(null);
    setFeedbackMsg('Actuation APPROVED: Solenoid valve activated. Twin sync updated.');
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleDeny = () => {
    setPendingApproval(null);
    setFeedbackMsg('Actuation OVERRIDDEN by Operator: Valve remained closed.');
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'hi' ? 'स्वचालन व बंद-पाश नियंत्रण (Closed-Loop Actuation)' : 'Automation & Closed-Loop Actuators'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'सेंस → सिंक → प्रेडिक्ट → रेकमेंड → एक्ट (मानव सत्यापन सहित)'
              : 'Sense → Sync → Predict → Recommend → Act → Re-sense loop with Human-in-the-Loop approval.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 flex items-center gap-1.5">
            <Zap size={14} className="text-emerald-600" />
            3 Active Auto-Pipelines
          </span>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <span>{feedbackMsg}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Human-in-the-Loop Pending Actuator Approval Callout */}
      {pendingApproval && (
        <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-extrabold text-amber-800 tracking-wider">
                  Human-In-The-Loop Approval Required
                </span>
                <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                  Safety Gate
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {pendingApproval}
              </p>
              <p className="text-xs text-amber-900/80 mt-0.5">
                Rule AR-01 triggered: Prevents accidental flooding during power fluctuations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleApprove}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
            >
              <CheckCircle2 size={16} />
              Approve Actuation
            </button>
            <button
              onClick={handleDeny}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
            >
              <XCircle size={16} />
              Reject / Override
            </button>
          </div>
        </div>
      )}

      {/* Automation Rules Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Active Decision Logic Rules</h3>
            <p className="text-xs text-slate-500">
              Trigger thresholds linked to edge microclimate and nutrient streams
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    {rule.id}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm">{rule.name}</h4>
                  <span className="text-xs font-semibold text-slate-500">
                    ({rule.targetPlot})
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">IF:</strong> {rule.condition}
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">THEN:</strong> {rule.action}
                </p>
                <div className="text-[11px] text-slate-500 flex items-center gap-2 pt-0.5">
                  <span>Last Fired: {rule.lastFired}</span>
                  {rule.requiresApproval && (
                    <span className="text-amber-700 font-semibold">• Operator Approval Gate Active</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => toggleRule(rule.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    rule.status === 'active'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  <Power size={13} />
                  {rule.status === 'active' ? 'Active' : 'Paused'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Discrete-Time PID Light Controller Section (Ojo et al. Paper Implementation) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Cpu size={18} className="text-indigo-600" />
              Discrete-Time PID Light Controller (Heliospectra PAR Optimization)
            </h3>
            <p className="text-xs text-slate-500">
              Implements Eq. 1: u_l[t+Tp] = kp·e_l[t] + ki·((e_l[t] - e_l[t-Tp])·Tp)/2 + kd·(e_l[t] - e_l[t-Tp])/Tp with distance-based spatial error weighting (94.88% within 2% error margin).
            </p>
          </div>
          <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-3 py-1 rounded-full border border-indigo-200">
            Sampling Interval: 15 min
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {/* Proportional Gain Kp */}
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Proportional Gain (k_p)</span>
              <span className="font-mono text-indigo-700">{kp}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={kp}
              onChange={(e) => setKp(parseFloat(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Instantaneous error compensation</span>
          </div>

          {/* Integral Gain Ki */}
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Integral Gain (k_i)</span>
              <span className="font-mono text-indigo-700">{ki}</span>
            </div>
            <input
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
              value={ki}
              onChange={(e) => setKi(parseFloat(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Accumulated solar drift compensation</span>
          </div>

          {/* Derivative Gain Kd */}
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Derivative Gain (k_d)</span>
              <span className="font-mono text-indigo-700">{kd}</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="0.2"
              step="0.01"
              value={kd}
              onChange={(e) => setKd(parseFloat(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Damping for sudden cloud transients</span>
          </div>
        </div>

        {/* Spatial Weighted Lamp Response Table */}
        <div className="p-3.5 bg-slate-900 text-white rounded-xl text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="font-bold text-emerald-400">Current Computed Actuator Output (u_l)</span>
            <span className="font-mono text-slate-400">Target PAR: 500 µmol/m²/s</span>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-3 text-center">
            <div>
              <span className="text-slate-400 block text-[11px]">Heliospectra Lamp 1 (East)</span>
              <span className="text-lg font-bold text-white font-mono mt-0.5 block">320 W (64%)</span>
              <span className="text-[10px] text-emerald-400">Error: +1.2%</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Heliospectra Lamp 2 (Center)</span>
              <span className="text-lg font-bold text-white font-mono mt-0.5 block">290 W (58%)</span>
              <span className="text-[10px] text-emerald-400">Error: -0.8%</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Heliospectra Lamp 3 (West)</span>
              <span className="text-lg font-bold text-white font-mono mt-0.5 block">310 W (62%)</span>
              <span className="text-[10px] text-emerald-400">Error: +0.4%</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
