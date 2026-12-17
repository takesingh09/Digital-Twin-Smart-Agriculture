import React, { useState } from 'react';
import { 
  Thermometer, 
  Droplet, 
  Droplets, 
  Sun, 
  Wind, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Zap, 
  Sliders, 
  Check, 
  Clock, 
  Play, 
  Sprout, 
  Layers, 
  ShieldCheck, 
  ExternalLink,
  ChevronRight,
  Info
} from 'lucide-react';
import { 
  GreenhouseComplexSummary, 
  GreenhouseZone, 
  GreenhouseAlert 
} from '../types/greenhouse';
import { ThreeGreenhouse, GreenhouseOverlayMode, GreenhouseRoofMode } from './ThreeGreenhouse';

interface DashboardViewProps {
  summary: GreenhouseComplexSummary;
  zones: GreenhouseZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  alerts: GreenhouseAlert[];
  onDismissAlert: (id: string) => void;
  onTriggerActuator: (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => void;
  onNavigateToTab: (tab: 'crops' | 'controls' | 'analytics' | 'hardware') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  zones,
  selectedZoneId,
  onSelectZone,
  alerts,
  onDismissAlert,
  onTriggerActuator,
  onNavigateToTab,
}) => {
  const [overlayMode, setOverlayMode] = useState<GreenhouseOverlayMode>('natural');
  const [roofMode, setRoofMode] = useState<GreenhouseRoofMode>('translucent');
  const [showDetailedSensors, setShowDetailedSensors] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const selectedZone = zones.find((z) => z.id === selectedZoneId) || zones[0];

  const handleAction = (zoneId: string, type: 'irrigation' | 'fan' | 'vent', label: string) => {
    onTriggerActuator(zoneId, type);
    setActionFeedback(`Action dispatched: ${label}`);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Action Feedback Toast if user triggered hardware */}
      {actionFeedback && (
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-lg flex items-center justify-between text-xs font-semibold animate-fadeIn border border-slate-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            <span>{actionFeedback}</span>
          </div>
          <span className="text-slate-400 text-[10px]">Hardware acknowledged (MQTT ack: 28ms)</span>
        </div>
      )}

      {/* ================= 1. PRIMARY SENSOR TELEMETRY CARDS ================= */}
      {/* Big numbers, clear units, and comfort status for the farmer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Air Temperature */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Thermometer size={22} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Air Temperature</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900 tracking-tight">
                    {summary.avgTemperatureC}°C
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600">Optimal</span>
                </div>
              </div>
            </div>
            {/* Sparkline curve */}
            <svg width="68" height="28" viewBox="0 0 68 28" className="overflow-visible">
              <path
                d="M 2,18 Q 18,14 34,16 T 50,10 T 66,12"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Range: 21.8°C — 26.4°C</span>
            <span className="text-slate-700 font-semibold">Target: 20–26°C</span>
          </div>
        </div>

        {/* Metric 2: Relative Humidity */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                <Droplets size={22} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Relative Humidity</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900 tracking-tight">
                    {summary.avgHumidityPct}%
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">RH</span>
                </div>
              </div>
            </div>
            {/* Sparkline curve */}
            <svg width="68" height="28" viewBox="0 0 68 28" className="overflow-visible">
              <path
                d="M 2,12 Q 18,18 34,15 T 50,22 T 66,16"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Bay 3 High: 79% RH</span>
            <span className="text-amber-600 font-semibold">Venting Active</span>
          </div>
        </div>

        {/* Metric 3: Substrate / Soil Moisture */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Droplet size={22} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Substrate Moisture</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900 tracking-tight">
                    {summary.avgSoilMoisturePct}%
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">VWC</span>
                </div>
              </div>
            </div>
            {/* Sparkline curve */}
            <svg width="68" height="28" viewBox="0 0 68 28" className="overflow-visible">
              <path
                d="M 2,16 Q 18,14 34,22 T 50,18 T 66,15"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Bay 2 Needs Drip: 43%</span>
            <span className="text-slate-700 font-semibold">Target: 60–75%</span>
          </div>
        </div>

        {/* Metric 4: Light Intensity & Solar PAR */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Sun size={22} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Solar PAR / Light</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900 tracking-tight">
                    {summary.avgLightPar}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">µmol/m²/s</span>
                </div>
              </div>
            </div>
            {/* Sparkline curve */}
            <svg width="68" height="28" viewBox="0 0 68 28" className="overflow-visible">
              <path
                d="M 2,24 Q 18,20 34,10 T 50,6 T 66,8"
                fill="none"
                stroke="#6366f1"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Peak Sun: 810 µmol</span>
            <span className="text-emerald-600 font-semibold">LEDs Idle (Saving kWh)</span>
          </div>
        </div>
      </div>

      {/* Expandable Secondary Supported Hardware Telemetry Drawer (CO2, VPD, Water Level, Fertigation EC) */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-xs border border-slate-200/90">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Zap size={14} className="text-emerald-600" />
              Connected Hardware Sensor Telemetry:
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-slate-600">
              CO₂: <strong className="text-slate-900">{summary.avgCo2Ppm} ppm</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-600">
              VPD: <strong className="text-slate-900">{summary.avgVpdKpa} kPa</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-600">
              Water Tower: <strong className="text-slate-900">{summary.waterReservoirLevelPct}% (13,200 L)</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-600">
              Daily Usage: <strong className="text-slate-900">{summary.dailyWaterUsageLiters} L</strong>
            </span>
          </div>
        </div>
      </div>

      {/* ================= 2. MAIN 3D GREENHOUSE HERO & ACTION COCKPIT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left/Center Column (8 cols): 3D Digital Twin & Zone Selector */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* 3D Replica Overlays Quick Toolbar */}
          <div className="flex items-center justify-between flex-wrap gap-2 bg-white px-4 py-2 rounded-2xl shadow-xs border border-slate-200/90 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <Layers size={14} className="text-emerald-600" />
                <span>Digital Twin Overlays:</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setOverlayMode('natural')}
                className={`px-3 py-1.5 rounded-xl font-bold transition ${
                  overlayMode === 'natural'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                🏛️ 3D Replica
              </button>
              <button
                onClick={() => setOverlayMode('thermal')}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                  overlayMode === 'thermal'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                }`}
              >
                <Thermometer size={13} />
                <span>Thermal Heatmap</span>
              </button>
              <button
                onClick={() => setOverlayMode('moisture')}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                  overlayMode === 'moisture'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                }`}
              >
                <Droplets size={13} />
                <span>Moisture Map</span>
              </button>
              <button
                onClick={() => setOverlayMode('humidity')}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                  overlayMode === 'humidity'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-cyan-700 bg-cyan-50 hover:bg-cyan-100'
                }`}
              >
                <Wind size={13} />
                <span>Humidity Risk</span>
              </button>
            </div>
          </div>

          {/* Interactive 3D Greenhouse Digital Twin */}
          <ThreeGreenhouse
            zones={zones}
            selectedZoneId={selectedZoneId}
            onSelectZone={onSelectZone}
            overlayMode={overlayMode}
            onChangeOverlayMode={setOverlayMode}
            roofMode={roofMode}
            onChangeRoofMode={setRoofMode}
            onTriggerActuator={onTriggerActuator}
          />

          {/* Quick Zone Health & Telemetry Strip */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Sprout size={16} className="text-emerald-600" />
                Greenhouse Growing Zones (Click to Focus in 3D)
              </h4>
              <button
                onClick={() => onNavigateToTab('crops')}
                className="text-xs text-emerald-700 font-bold hover:underline flex items-center gap-0.5"
              >
                <span>View Full Crop Drilldown</span>
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {zones.map((zone) => {
                const isSelected = zone.id === selectedZoneId;
                const hasAlert = zone.activeAlerts.length > 0;

                return (
                  <button
                    key={zone.id}
                    onClick={() => onSelectZone(zone.id)}
                    className={`p-3 rounded-2xl border text-left transition relative ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                        : hasAlert
                        ? 'border-amber-300 bg-amber-50/50 hover:bg-amber-50'
                        : 'border-slate-200/80 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                        isSelected 
                          ? 'bg-white/20 text-white' 
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {zone.code}
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: zone.color }} />
                    </div>

                    <span className={`text-xs font-bold block truncate ${
                      isSelected ? 'text-white' : 'text-slate-900'
                    }`}>
                      {zone.crop}
                    </span>

                    <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[11px] ${
                      isSelected ? 'border-white/20 text-slate-300' : 'border-slate-100 text-slate-500'
                    }`}>
                      <span>{zone.telemetry.tempC}°C</span>
                      <span className={hasAlert ? (isSelected ? 'text-amber-300 font-bold' : 'text-amber-700 font-bold') : ''}>
                        {zone.telemetry.humidityPct}% RH
                      </span>
                    </div>

                    {hasAlert && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-500 ring-2 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Column (4 cols): Alerts, Smart Directives & Quick Controls */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Card 1: Abnormal Conditions & Smart Alerts */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200/90">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Abnormal Alerts</h4>
                  <span className="text-[10px] text-slate-500 font-medium">Automatic Hardware Rule Triggers</span>
                </div>
              </div>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {alerts.length} Active
              </span>
            </div>

            {alerts.length === 0 ? (
              <div className="p-4 bg-emerald-50 rounded-xl text-center text-xs text-emerald-800 font-medium flex items-center justify-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <span>All greenhouse bays operating within optimal setpoints.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3.5 rounded-xl border border-amber-200/90 bg-amber-50/40 text-xs space-y-2 hover:bg-amber-50/70 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-slate-900 block">{alert.title}</span>
                        <span className="text-[10px] font-bold text-amber-800 uppercase tracking-tight">
                          {alert.zoneName} • {alert.timestamp}
                        </span>
                      </div>
                      <span className="text-xs font-black text-rose-600 bg-white px-2 py-0.5 rounded-md border border-rose-200 shrink-0">
                        {alert.currentValue}
                      </span>
                    </div>

                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {alert.message}
                    </p>

                    {/* 1-Click Action Button for the Farmer */}
                    <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500 truncate">
                        Target: {alert.thresholdValue}
                      </span>
                      
                      {alert.metric === 'soil_moisture' && (
                        <button
                          onClick={() => handleAction('bay-2', 'irrigation', 'Bay 2 10-Minute Drip Cycle')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition shadow-xs flex items-center gap-1 shrink-0"
                        >
                          <Play size={11} fill="white" />
                          <span>Trigger Drip (10m)</span>
                        </button>
                      )}

                      {alert.metric === 'humidity' && (
                        <button
                          onClick={() => handleAction('bay-3', 'fan', 'Bay 3 Ridge Vent & Fan Purge')}
                          className="px-2.5 py-1 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-[11px] transition shadow-xs flex items-center gap-1 shrink-0"
                        >
                          <Wind size={11} />
                          <span>Run Exhaust Fan</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Practical Agronomic Smart Recommendations */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200/90">
            <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <Sprout size={16} className="text-emerald-600" />
              Smart Farmer Recommendations
            </h4>
            <p className="text-[11px] text-slate-500 mb-3">
              Generated from real-time microclimate sensors & crop phenology
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  1
                </span>
                <div>
                  <span className="font-bold text-slate-900 block">Bay 2 Soil Hydration</span>
                  <span className="text-slate-600 text-[11px]">
                    Coco peat moisture is 43%. Schedule 10-minute pulse fertigation before 11:30 AM to prevent flower abortion in cluster tomatoes.
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-cyan-100 text-cyan-800 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  2
                </span>
                <div>
                  <span className="font-bold text-slate-900 block">Bay 3 Moisture Venting</span>
                  <span className="text-slate-600 text-[11px]">
                    Keep roof louvers at 70% open until 1:00 PM to bring humidity down from 79% to 65% RH without chilling the lettuce crop.
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  3
                </span>
                <div>
                  <span className="font-bold text-slate-900 block">LED Photoperiod Savings</span>
                  <span className="text-slate-600 text-[11px]">
                    Natural sunlight PAR has reached 620 µmol/m²/s. Supplemental LED lighting remains off, saving an estimated ₹420 in electricity today.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Water Reservoir & Hardware Gateway Status */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200/90">
            <h4 className="font-bold text-slate-900 text-sm mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Droplet size={16} className="text-blue-600" />
                Water & Fertigation Reserves
              </span>
              <span className="text-xs font-black text-blue-700">88% Capacity</span>
            </h4>

            {/* Visual Tank Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden mb-2">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${summary.waterReservoirLevelPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
              <span>Remaining: 13,200 L</span>
              <span>Total Tank: 15,000 L</span>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="text-slate-500 text-[10px] block">Line Pressure</span>
                <span className="font-black text-slate-900 text-sm">2.3 bar</span>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="text-slate-500 text-[10px] block">Delivery Rate</span>
                <span className="font-black text-slate-900 text-sm">38.5 L/min</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
