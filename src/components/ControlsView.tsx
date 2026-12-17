import React, { useState } from 'react';
import { 
  Sliders, 
  Wind, 
  Droplet, 
  Sun, 
  Power, 
  CheckCircle2, 
  ShieldCheck, 
  Play, 
  Square, 
  RotateCcw,
  Zap,
  Clock
} from 'lucide-react';
import { GreenhouseZone } from '../types/greenhouse';

interface ControlsViewProps {
  zones: GreenhouseZone[];
  onTriggerActuator: (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => void;
}

export const ControlsView: React.FC<ControlsViewProps> = ({
  zones,
  onTriggerActuator,
}) => {
  const [activeZoneId, setActiveZoneId] = useState<string>('bay-2');
  const [ventPositions, setVentPositions] = useState<Record<string, number>>({
    'bay-1': 35,
    'bay-2': 45,
    'bay-3': 70,
    'bay-4': 30,
    'bay-5': 20,
  });
  const [activeFans, setActiveFans] = useState<Record<string, boolean>>({
    'bay-1': false,
    'bay-2': true,
    'bay-3': true,
    'bay-4': false,
    'bay-5': false,
  });
  const [activeDrips, setActiveDrips] = useState<Record<string, boolean>>({
    'bay-1': false,
    'bay-2': false,
    'bay-3': true,
    'bay-4': false,
    'bay-5': false,
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const selectedZone = zones.find(z => z.id === activeZoneId) || zones[0];

  const handleVentChange = (val: number) => {
    setVentPositions(prev => ({ ...prev, [activeZoneId]: val }));
    onTriggerActuator(activeZoneId, 'vent');
    setStatusMessage(`${selectedZone.name}: Roof vents adjusted to ${val}%`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const toggleFan = () => {
    const next = !activeFans[activeZoneId];
    setActiveFans(prev => ({ ...prev, [activeZoneId]: next }));
    onTriggerActuator(activeZoneId, 'fan');
    setStatusMessage(`${selectedZone.name}: Exhaust fan ${next ? 'activated' : 'stopped'}`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const toggleDrip = () => {
    const next = !activeDrips[activeZoneId];
    setActiveDrips(prev => ({ ...prev, [activeZoneId]: next }));
    onTriggerActuator(activeZoneId, 'irrigation');
    setStatusMessage(`${selectedZone.name}: Drip irrigation solenoid ${next ? 'opened' : 'closed'}`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sliders size={24} className="text-emerald-600" />
            Greenhouse Climate & Irrigation Automation
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time actuator control for motorized roof louvers, exhaust fans, fertigation valves, and lighting
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-emerald-200">
          <ShieldCheck size={16} className="text-emerald-600" />
          <span>Hardware Relay System: Connected & Operational</span>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-md text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main Grid: Zone Selector + Actuator Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column (4 cols): Select Bay to Control */}
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">Select Greenhouse Bay</h3>
          
          <div className="space-y-2">
            {zones.map((zone) => {
              const isSelected = zone.id === activeZoneId;
              const fanRunning = activeFans[zone.id];
              const dripRunning = activeDrips[zone.id];

              return (
                <button
                  key={zone.id}
                  onClick={() => setActiveZoneId(zone.id)}
                  className={`w-full p-4 rounded-2xl border text-left transition ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                      : 'border-slate-200/90 bg-white hover:bg-slate-50 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-extrabold text-sm">{zone.name}</span>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: zone.color }} />
                  </div>
                  
                  <span className={`text-xs block mb-2 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {zone.crop}
                  </span>

                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <span className={`px-2 py-0.5 rounded-md ${
                      fanRunning
                        ? (isSelected ? 'bg-cyan-500 text-white' : 'bg-cyan-100 text-cyan-800')
                        : (isSelected ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500')
                    }`}>
                      Fan: {fanRunning ? 'Active' : 'Off'}
                    </span>

                    <span className={`px-2 py-0.5 rounded-md ${
                      dripRunning
                        ? (isSelected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800')
                        : (isSelected ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500')
                    }`}>
                      Drip: {dripRunning ? 'Pumping' : 'Idle'}
                    </span>

                    <span className={`px-2 py-0.5 rounded-md ${
                      isSelected ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500'
                    }`}>
                      Vent: {ventPositions[zone.id] || 30}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column (8 cols): Interactive Hardware Controls for Selected Bay */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Active Zone Status Pill */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Currently Controlling:</span>
              <h3 className="text-lg font-black text-slate-900">{selectedZone.name} ({selectedZone.crop})</h3>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="bg-slate-100 px-3 py-1.5 rounded-xl text-slate-700">Temp: {selectedZone.telemetry.tempC}°C</span>
              <span className="bg-slate-100 px-3 py-1.5 rounded-xl text-slate-700">Humidity: {selectedZone.telemetry.humidityPct}%</span>
              <span className="bg-slate-100 px-3 py-1.5 rounded-xl text-slate-700">Moisture: {selectedZone.telemetry.soilMoisturePct}%</span>
            </div>
          </div>

          {/* Actuator 1: Motorized Roof Louver Vents */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Wind size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Motorized Roof Ridge Louvers</h4>
                  <span className="text-xs text-slate-500">Linear actuator aperture position</span>
                </div>
              </div>
              <span className="text-base font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-xl">
                {ventPositions[activeZoneId] || 35}% Open
              </span>
            </div>

            {/* Slider */}
            <div className="pt-2">
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={ventPositions[activeZoneId] || 35}
                onChange={(e) => handleVentChange(Number(e.target.value))}
                className="w-full accent-slate-900 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-bold mt-1">
                <span>0% (Closed - Night/Cold)</span>
                <span>50% (Standard Purge)</span>
                <span>100% (Full Thermal Chimney)</span>
              </div>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex items-center gap-2 pt-1">
              {[0, 25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  onClick={() => handleVentChange(pct)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    (ventPositions[activeZoneId] || 35) === pct
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Actuator 2: Exhaust Ventilation Fan */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                activeFans[activeZoneId] ? 'bg-cyan-100 text-cyan-700' : 'bg-slate-100 text-slate-500'
              }`}>
                <Wind size={20} className={activeFans[activeZoneId] ? 'animate-spin' : ''} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Gable Exhaust Fan</h4>
                <span className="text-xs text-slate-500">
                  {activeFans[activeZoneId] ? 'High-capacity fan active (750 m³/h)' : 'Fan stopped in standby mode'}
                </span>
              </div>
            </div>

            <button
              onClick={toggleFan}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs ${
                activeFans[activeZoneId]
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <Power size={14} />
              <span>{activeFans[activeZoneId] ? 'Stop Fan' : 'Start Exhaust Fan'}</span>
            </button>
          </div>

          {/* Actuator 3: Drip Fertigation Solenoid Valve */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                activeDrips[activeZoneId] ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}>
                <Droplet size={20} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Drip Irrigation Solenoid Valve</h4>
                <span className="text-xs text-slate-500">
                  {activeDrips[activeZoneId] ? 'Delivering 8.2 L/min fertigation solution' : 'Solenoid valve closed (Pressure: 2.3 bar)'}
                </span>
              </div>
            </div>

            <button
              onClick={toggleDrip}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs ${
                activeDrips[activeZoneId]
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <Play size={14} fill="white" />
              <span>{activeDrips[activeZoneId] ? 'Stop Drip Cycle' : 'Start 10-Min Pulse Drip'}</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
