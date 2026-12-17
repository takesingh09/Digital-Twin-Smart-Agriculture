import React from 'react';
import { 
  Sprout, 
  Calendar, 
  Droplet, 
  Thermometer, 
  Sun, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Tag
} from 'lucide-react';
import { GreenhouseZone } from '../types/greenhouse';

interface CropsViewProps {
  zones: GreenhouseZone[];
  onSelectZone: (zoneId: string) => void;
  onNavigateToDashboard: () => void;
}

export const CropsView: React.FC<CropsViewProps> = ({
  zones,
  onSelectZone,
  onNavigateToDashboard,
}) => {
  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sprout size={24} className="text-emerald-600" />
            Greenhouse Crop Zones & Canopy Health
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time crop phenology, growing stages, plant counts, and root-zone sensor telemetry
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="bg-emerald-50 text-emerald-800 font-bold px-3 py-1.5 rounded-xl border border-emerald-200">
            5 Active Greenhouse Bays
          </div>
          <div className="bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-xl">
            10,780 Total Plants
          </div>
        </div>
      </div>

      {/* Grid of Greenhouse Crop Bays */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {zones.map((zone) => {
          const hasAlert = zone.activeAlerts.length > 0;

          return (
            <div
              key={zone.id}
              className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                {/* Zone Code & Health Score Badge */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: zone.color }} />
                    <span className="text-xs font-black uppercase text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                      {zone.code}
                    </span>
                    <h3 className="font-extrabold text-slate-900 text-base">{zone.name.split('—')[1] || zone.name}</h3>
                  </div>

                  <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                    zone.healthScore >= 95
                      ? 'bg-emerald-100 text-emerald-800'
                      : zone.healthScore >= 90
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    Health: {zone.healthScore}%
                  </span>
                </div>

                {/* Crop Name & Variety */}
                <div className="mb-4">
                  <span className="text-sm font-bold text-slate-900 block">{zone.crop}</span>
                  <span className="text-xs text-slate-500 font-medium">Variety: {zone.cropVariety}</span>
                </div>

                {/* Phenology & Growing Metrics */}
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Sprout size={13} className="text-emerald-600" />
                      Growth Stage:
                    </span>
                    <span className="font-bold text-slate-900">{zone.cropStage}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Tag size={13} className="text-indigo-600" />
                      Plant Count:
                    </span>
                    <span className="font-bold text-slate-900">{zone.plantCount.toLocaleString()} plants</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Calendar size={13} className="text-slate-600" />
                      Harvest Window:
                    </span>
                    <span className="font-bold text-slate-900">{zone.targetHarvestDate}</span>
                  </div>
                </div>

                {/* Live Microclimate Telemetry Grid */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Air Temp</span>
                    <span className="font-black text-slate-900 text-sm">{zone.telemetry.tempC}°C</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Humidity</span>
                    <span className={`font-black text-sm ${zone.telemetry.humidityPct > 75 ? 'text-amber-600' : 'text-slate-900'}`}>
                      {zone.telemetry.humidityPct}%
                    </span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Moisture</span>
                    <span className={`font-black text-sm ${zone.telemetry.soilMoisturePct < 50 ? 'text-rose-600' : 'text-slate-900'}`}>
                      {zone.telemetry.soilMoisturePct}%
                    </span>
                  </div>
                </div>

                {/* Alert Warning if abnormal */}
                {hasAlert && (
                  <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5 mb-3">
                    <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>{zone.activeAlerts[0]}</span>
                  </div>
                )}
              </div>

              {/* Action: Focus on 3D Map */}
              <button
                onClick={() => {
                  onSelectZone(zone.id);
                  onNavigateToDashboard();
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
              >
                <span>Inspect in 3D Greenhouse Twin</span>
                <ArrowRight size={13} />
              </button>
            </div>
          );
        })}
      </div>

    </div>
  );
};
