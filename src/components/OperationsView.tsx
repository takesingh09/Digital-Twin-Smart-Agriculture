import React, { useState } from 'react';
import { 
  Droplet, 
  Play, 
  Clock, 
  SkipForward, 
  CheckCircle2, 
  AlertCircle, 
  Wind, 
  Thermometer, 
  Activity, 
  Sparkles,
  BarChart3,
  Calendar
} from 'lucide-react';
import { PlotData, SensorNode } from '../types/agritwin';

interface OperationsViewProps {
  plots: PlotData[];
  sensors: SensorNode[];
  lang: 'en' | 'hi';
}

export const OperationsView: React.FC<OperationsViewProps> = ({ plots, sensors, lang }) => {
  const [irrigationStatus, setIrrigationStatus] = useState<Record<string, 'idle' | 'running' | 'scheduled' | 'skipped'>>({
    A: 'scheduled',
    B: 'idle',
    C: 'idle',
    D: 'idle',
  });

  const [notification, setNotification] = useState<string | null>(null);

  const handleAction = (plotId: string, action: 'running' | 'scheduled' | 'skipped') => {
    setIrrigationStatus((prev) => ({ ...prev, [plotId]: action }));
    const msg = action === 'running' 
      ? `Actuating Solenoid Valve Zone for Plot ${plotId} (40 min cycle initiated)`
      : action === 'scheduled'
      ? `Scheduled auto-cycle for Plot ${plotId} tomorrow at 06:30 AM`
      : `Skipped next cycle for Plot ${plotId} due to adequate soil moisture`;
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Phenotypic Growth Trajectory data from CDTS research paper (Ojo et al.)
  const growthCurveData = [
    { dat: 1, gtWeight: 1.2, predWeight: 1.0, gtLeaf: 18, predLeaf: 16 },
    { dat: 5, gtWeight: 4.8, predWeight: 4.2, gtLeaf: 95, predLeaf: 88 },
    { dat: 11, gtWeight: 16.5, predWeight: 14.8, gtLeaf: 340, predLeaf: 310 },
    { dat: 14, gtWeight: 26.2, predWeight: 22.9, gtLeaf: 580, predLeaf: 520 },
    { dat: 20, gtWeight: 48.6, predWeight: 47.1, gtLeaf: 910, predLeaf: 790 },
    { dat: 25, gtWeight: 84.2, predWeight: 81.5, gtLeaf: 1780, predLeaf: 1650 },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Page Title & Status Banner */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'hi' ? 'खेत संचालन व सिंचाई अनुसूची' : 'Farm Operations & Precision Schedules'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'सेंसर आधारित स्वचालित सिंचाई, स्प्रे खिड़की और वास्तविक समय विकास मॉडल'
              : 'Closed-loop irrigation dispatch, spray weather window, and multimodal phenotypic forward models.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            LoRaWAN Edge Controller Active
          </span>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Grid: Irrigation Dispatcher & Spray Window */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Irrigation Scheduling Deck */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Droplet className="text-sky-600" size={20} />
              <h3 className="font-bold text-slate-900 text-base">
                {lang === 'hi' ? 'प्लॉट-वार सिंचाई नियंत्रण (Run / Schedule / Skip)' : 'Per-Zone Irrigation Actuation (Run / Schedule / Skip)'}
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Soil Moisture Threshold: &lt; 55%
            </span>
          </div>

          <div className="space-y-3">
            {plots.map((plot) => {
              const currentStatus = irrigationStatus[plot.id] || 'idle';
              return (
                <div
                  key={plot.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-3.5 h-3.5 rounded-full mt-1 shrink-0" style={{ backgroundColor: plot.color }} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{plot.name} ({plot.crop})</h4>
                        <span className="text-xs bg-white border border-slate-200 px-2 py-0.5 rounded-md font-mono text-slate-600">
                          {plot.areaAcres} ac
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          plot.soilMoisture < 60 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          Moisture: {plot.soilMoisture}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Last Run: {plot.lastIrrigated} • Recommended Vol: {plot.areaAcres * 120} L
                      </p>
                    </div>
                  </div>

                  {/* Actuation Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleAction(plot.id, 'running')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        currentStatus === 'running'
                          ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      <Play size={13} />
                      {currentStatus === 'running' ? 'Running' : 'Run Now (40m)'}
                    </button>

                    <button
                      onClick={() => handleAction(plot.id, 'scheduled')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        currentStatus === 'scheduled'
                          ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-300'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                      }`}
                    >
                      <Clock size={13} />
                      {currentStatus === 'scheduled' ? 'Scheduled 6:30 AM' : 'Schedule'}
                    </button>

                    <button
                      onClick={() => handleAction(plot.id, 'skipped')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        currentStatus === 'skipped'
                          ? 'bg-slate-700 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <SkipForward size={13} />
                      {currentStatus === 'skipped' ? 'Skipped' : 'Skip'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Spray Window & Agro-Weather Radar */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 shadow-xs border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Wind size={18} className="text-amber-500" />
              Spray Window Radar
            </h3>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              Safe to Spray
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Pesticide & bacterial spray feasibility calculated via ambient wind speed, solar PAR, and 24-hour precipitation radar.
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
              <span className="text-slate-600">Wind Velocity:</span>
              <span className="font-bold text-slate-900">12 km/h (Limit: &lt; 18 km/h)</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
              <span className="text-slate-600">Rain Probability:</span>
              <span className="font-bold text-slate-900">0% (Safe next 36h)</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
              <span className="text-slate-600">Optimal Spray Time:</span>
              <span className="font-bold text-emerald-700">Before 10:30 AM</span>
            </div>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
            <p className="font-bold mb-0.5">Plot A Action Plan:</p>
            <p className="leading-relaxed">
              Clear weeds in water channel first, then apply Bacillus subtilis inoculant by 11:30 AM before surface temperature exceeds 34°C.
            </p>
          </div>
        </div>

      </div>

      {/* IoT Sensors Telemetry Live Matrix */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Physical Space: Distributed IoT Sensor Telemetry (Layer 1 & 2)
            </h3>
            <p className="text-xs text-slate-500">
              LoRaWAN 11-byte microclimate and 17-byte nutrient payloads transmitted at 15 & 20 min intervals (PDR &gt; 97%)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="pb-3 font-semibold">Node ID</th>
                <th className="pb-3 font-semibold">Location</th>
                <th className="pb-3 font-semibold">Type</th>
                <th className="pb-3 font-semibold">Live Telemetry</th>
                <th className="pb-3 font-semibold">Battery</th>
                <th className="pb-3 font-semibold">PDR</th>
                <th className="pb-3 font-semibold">Latency</th>
                <th className="pb-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sensors.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 font-mono font-bold text-slate-900">{s.id}</td>
                  <td className="py-3 font-medium text-slate-700">{s.name}</td>
                  <td className="py-3 uppercase text-[10px] font-bold text-slate-500">{s.type}</td>
                  <td className="py-3 font-mono">
                    {s.values.temperatureC && <span className="mr-2">{s.values.temperatureC}°C</span>}
                    {s.values.soilMoisture && <span className="mr-2 text-sky-700">Moist: {s.values.soilMoisture}%</span>}
                    {s.values.ec && <span className="mr-2 text-emerald-700">EC: {s.values.ec} mS/cm</span>}
                    {s.values.pH && <span className="mr-2 text-purple-700">pH: {s.values.pH}</span>}
                    {s.values.par && <span>PAR: {s.values.par} µmol</span>}
                  </td>
                  <td className="py-3">
                    <span className="font-semibold text-slate-800">{s.battery}%</span>
                  </td>
                  <td className="py-3 text-emerald-700 font-bold">{s.pdr}%</td>
                  <td className="py-3 font-mono text-slate-500">{s.latencyMs} ms</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      ONLINE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multimodal Plant Model (MPM) Growth Curves (Ojo et al. Research Paper) */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Activity className="text-emerald-600" size={18} />
              AI Phenotypic Forward Model: Fresh Weight & Leaf Area vs. Days After Transplant (DAT)
            </h3>
            <p className="text-xs text-slate-500">
              Fuses edge-AI vision canopy embeddings with microclimate LSTM streams (Model R² = 0.928, MAPE = 24.7%)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span className="w-3 h-0.5 bg-blue-600" /> Ground Truth
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="w-3 h-0.5 bg-emerald-600 border-dashed" /> CDTS Digital Twin Prediction
            </span>
          </div>
        </div>

        {/* Growth Curves SVG */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Fresh Weight Graph */}
          <div className="p-3 bg-slate-50 rounded-xl">
            <h4 className="text-xs font-bold text-slate-700 mb-2">Fresh Weight (g) vs DAT</h4>
            <div className="h-44 w-full relative">
              <svg width="100%" height="100%" viewBox="0 0 320 150" className="overflow-visible">
                {/* Grid lines */}
                <line x1="30" y1="20" x2="310" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="60" x2="310" y2="60" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="100" x2="310" y2="100" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="130" x2="310" y2="130" stroke="#94a3b8" />

                {/* Ground Truth Curve (Blue) */}
                <path
                  d="M 30,128 Q 70,125 110,118 T 170,95 T 240,65 T 300,25"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                />

                {/* Twin Prediction Curve (Emerald dashed) */}
                <path
                  d="M 30,128 Q 70,126 110,120 T 170,98 T 240,68 T 300,30"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeDasharray="4 2"
                />

                {/* X-axis labels */}
                <text x="30" y="145" fontSize="9" fill="#64748b">1 DAT</text>
                <text x="90" y="145" fontSize="9" fill="#64748b">5 DAT</text>
                <text x="150" y="145" fontSize="9" fill="#64748b">11 DAT</text>
                <text x="210" y="145" fontSize="9" fill="#64748b">14 DAT</text>
                <text x="260" y="145" fontSize="9" fill="#64748b">20 DAT</text>
                <text x="295" y="145" fontSize="9" fill="#64748b">25 DAT</text>
              </svg>
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>MAPE: 24.71%</span>
              <span className="text-emerald-700 font-bold">R²: 0.928</span>
            </div>
          </div>

          {/* Leaf Area Graph */}
          <div className="p-3 bg-slate-50 rounded-xl">
            <h4 className="text-xs font-bold text-slate-700 mb-2">Leaf Area (cm²) vs DAT</h4>
            <div className="h-44 w-full relative">
              <svg width="100%" height="100%" viewBox="0 0 320 150" className="overflow-visible">
                {/* Grid lines */}
                <line x1="30" y1="20" x2="310" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="60" x2="310" y2="60" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="100" x2="310" y2="100" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="30" y1="130" x2="310" y2="130" stroke="#94a3b8" />

                {/* Ground Truth Curve */}
                <path
                  d="M 30,128 Q 70,124 110,110 T 170,80 T 240,48 T 300,22"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                />

                {/* Twin Prediction Curve */}
                <path
                  d="M 30,128 Q 70,125 110,114 T 170,86 T 240,55 T 300,34"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeDasharray="4 2"
                />

                {/* X-axis labels */}
                <text x="30" y="145" fontSize="9" fill="#64748b">1 DAT</text>
                <text x="90" y="145" fontSize="9" fill="#64748b">5 DAT</text>
                <text x="150" y="145" fontSize="9" fill="#64748b">11 DAT</text>
                <text x="210" y="145" fontSize="9" fill="#64748b">14 DAT</text>
                <text x="260" y="145" fontSize="9" fill="#64748b">20 DAT</text>
                <text x="295" y="145" fontSize="9" fill="#64748b">25 DAT</text>
              </svg>
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>MAPE: 17.87%</span>
              <span className="text-emerald-700 font-bold">R²: 0.903</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
