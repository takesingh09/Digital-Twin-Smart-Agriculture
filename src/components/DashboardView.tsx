import React, { useState } from 'react';
import { Box, CheckCircle2, Droplet, Droplets, Sun, Thermometer, ArrowRight, AlertTriangle, MapPin } from 'lucide-react';
import type { GreenhouseComplexSummary, GreenhouseZone } from '../types/greenhouse';
import { ThreeGreenhouse, GreenhouseOverlayMode, GreenhouseRoofMode } from './ThreeGreenhouse';

interface DashboardViewProps {
  summary: GreenhouseComplexSummary;
  zones: GreenhouseZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  onTriggerActuator: (zoneId: string, actuator: 'irrigation' | 'fan' | 'vent') => void;
  onNavigateToTab: (tab: 'crops' | 'controls' | 'analytics' | 'hardware') => void;
}

const metrics = [
  ['tempC', 'Air temperature', '°C', Thermometer, 'thermal', 'bg-orange-50 text-orange-700'],
  ['humidityPct', 'Humidity', '%', Droplets, 'humidity', 'bg-sky-50 text-sky-700'],
  ['soilMoisturePct', 'Soil moisture', '%', Droplet, 'moisture', 'bg-emerald-50 text-emerald-700'],
  ['lightPar', 'Light · PAR', 'µmol/m²/s', Sun, 'natural', 'bg-yellow-50 text-yellow-700'],
] as const;

const panel = 'min-w-0 rounded-2xl border border-[#dce6e1] bg-white shadow-xs';
const link = 'flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline cursor-pointer';

export function DashboardView({summary, zones, selectedZoneId, onSelectZone, onTriggerActuator, onNavigateToTab}: DashboardViewProps) {
  const [overlay, setOverlay] = useState<GreenhouseOverlayMode>('natural');
  const [roof, setRoof] = useState<GreenhouseRoofMode>('translucent');
  const [feedback, setFeedback] = useState('');
  const growing = zones.filter(z => z.plantCount > 0);
  const issues = growing.filter(z => z.activeAlerts.length);
  const zone = zones.find(z => z.id === selectedZoneId) ?? zones[0];
  const {telemetry: t, thresholds: limits} = zone;
  const tank = zone.id === 'water-tower';
  const dry = !tank && t.soilMoisturePct < limits.soilMoistureMin;
  const humid = !tank && t.humidityPct > limits.humidityMax;
  const readings = [
    ['Temperature', t.tempC, '°C', limits.tempMin, limits.tempMax],
    ['Humidity', t.humidityPct, '%', limits.humidityMin, limits.humidityMax],
    [tank ? 'Tank level' : 'Soil moisture', t.soilMoisturePct, '%', limits.soilMoistureMin, limits.soilMoistureMax],
  ] as const;

  function select(id: string) {
    setFeedback('');
    onSelectZone(id);
  }

  function simulate(action: 'fan' | 'irrigation' | 'vent') {
    onTriggerActuator(zone.id, action);
    setFeedback(action === 'fan' ? 'Fan started' : action === 'irrigation' ? 'Drip valve opened' : 'Roof vent set to 50%');
  }

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 text-[#163c34] lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Greenhouse overview</h1>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-600"><MapPin size={14}/>{summary.location}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {issues.length ? issues.map(z => (
            <button key={z.id} onClick={() => select(z.id)} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100">
              <AlertTriangle size={14}/>{z.code} · {z.telemetry.humidityPct > z.thresholds.humidityMax ? 'High humidity' : 'Low moisture'}
            </button>
          )) : <span className="text-sm">All growing zones clear</span>}
        </div>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([key, label, unit, Icon, mode, color]) => {
          const values = growing.map(z => z.telemetry[key]);
          const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
          return (
            <button key={key} onClick={() => setOverlay(mode)} title={'Show ' + mode + ' view'}
              className={panel + ' cursor-pointer p-3 text-left hover:border-emerald-600 sm:p-4'}>
              <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-600 sm:text-sm">
                {label}<Icon size={30} className={'shrink-0 rounded-lg p-1.5 ' + color}/>
              </div>
              <div className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {Number(avg.toFixed(1))} <span className="text-sm font-medium text-slate-500">{unit}</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">{growing.length} zones · {Math.min(...values)}–{Math.max(...values)}</div>
            </button>
          );
        })}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className={panel + ' overflow-hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <h2 className="flex items-center gap-2 font-bold"><Box size={19}/>Digital twin</h2>
            <div className="flex max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              {(['natural','thermal','humidity','moisture'] as const).map(mode => (
                <button key={mode} aria-pressed={mode === overlay} onClick={() => setOverlay(mode)}
                  className="cursor-pointer rounded-lg px-2 py-2 capitalize text-slate-600 aria-pressed:bg-emerald-900 aria-pressed:text-white">
                  {mode === 'natural' ? '3D' : mode}
                </button>
              ))}
            </div>
          </div>
          <ThreeGreenhouse zones={zones} selectedZoneId={zone.id} onSelectZone={select}
            overlayMode={overlay} roofMode={roof} onChangeRoofMode={setRoof}/>
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 p-3">
            {zones.map(z => (
              <button key={z.id} aria-pressed={z.id === zone.id} onClick={() => select(z.id)}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold hover:border-emerald-700 aria-pressed:border-emerald-800 aria-pressed:bg-emerald-50">
                <span className={'size-2 rounded-full ' + (z.activeAlerts.length ? 'bg-amber-500' : 'bg-emerald-500')}/>{z.code}
              </button>
            ))}
          </div>
        </section>
        <section aria-label="Zone details" className={panel + ' p-5'}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="uppercase tracking-widest text-emerald-700">{zone.code}</span>
            {zone.activeAlerts.length ? <span className="text-amber-800">Needs attention</span> :
              <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 size={14}/>Optimal</span>}
          </div>
          <h2 className="mt-2 text-xl font-bold tracking-tight">{zone.crop}</h2>
          <p className="mt-1 text-xs text-slate-500">{zone.cropStage}</p>
          {!tank && <p className="mt-2 text-xs font-semibold">{zone.plantCount.toLocaleString()} plants · Health {zone.healthScore}/100</p>}
          <div className="my-4 divide-y divide-slate-100 border-y border-slate-100">
            {readings.map(([name,value,unit,min,max]) => {
              const warning = value < min || value > max;
              return <div key={name} className="py-3">
                <div className="flex justify-between text-sm font-semibold">{name}
                  <span className={warning ? 'text-amber-800' : ''}>{value}{unit} {value < min ? '↓ Low' : value > max ? '↑ High' : ''}</span>
                </div>
                <div className="relative my-2 h-1.5 rounded-full bg-slate-100">
                  <div className="absolute h-full rounded-full bg-emerald-300" style={{ left: min + '%', width: (max - min) + '%' }}/>
                  <span className={'absolute top-1/2 size-3 -translate-1/2 rounded-full ring-2 ring-white ' + (warning ? 'bg-amber-500' : 'bg-emerald-900')} style={{left:value + '%'}}/>
                </div>
                <p className="text-xs text-slate-500">Target {min}–{max}{unit}</p>
              </div>;
            })}
          </div>
          {(dry || humid) && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            <p>{dry ? 'Moisture is ' + (limits.soilMoistureMin - t.soilMoisturePct) + ' points below the minimum.' :
              'Humidity is ' + (t.humidityPct - limits.humidityMax) + ' points above the maximum.'}</p>
            <button className="mt-2 w-full cursor-pointer rounded-lg bg-emerald-900 p-2.5 font-semibold text-white hover:bg-emerald-800" onClick={() => simulate(dry ? 'irrigation' : 'fan')}>
              {dry ? 'Simulate drip irrigation' : 'Simulate exhaust fan'}
            </button>
          </div>}
          <p role="status" className="text-sm font-semibold text-emerald-700">{feedback && feedback + ' · Simulated'}</p>
          <details className="mt-3 text-xs leading-6">
            <summary className="cursor-pointer font-semibold">More readings & equipment</summary>
            <p>pH {t.ph} · EC {t.ecMsCm} mS/cm · Flow {t.waterFlowLpm} L/min</p>
            {!tank && <>
              <p>CO₂ {t.co2Ppm} ppm · VPD {t.vpdKpa} kPa</p>
              <p>PAR {t.lightPar} µmol/m²/s · Harvest target {zone.targetHarvestDate}</p>
              <p>Valve {zone.actuators.irrigationValveOpen ? 'open' : 'closed'} · Fan {zone.actuators.exhaustFanRunning ? 'on' : 'off'} · Vent {zone.actuators.roofVentOpenPct}%</p>
              {zone.id.startsWith('bay-') && <button className={link} onClick={() => simulate('vent')}>Simulate 50% roof opening</button>}
            </>}
          </details>
          <div className="mt-4 flex justify-between">
            <button className={link} onClick={() => onNavigateToTab('controls')}>Controls <ArrowRight size={14}/></button>
            <button className={link} onClick={() => onNavigateToTab('analytics')}>View trends <ArrowRight size={14}/></button>
          </div>
        </section>
      </div>
      <div className={panel + ' mt-5 flex flex-wrap items-center justify-between gap-4 p-4 text-sm'}>
        <button className={link} onClick={() => select('water-tower')}>Reservoir {summary.waterReservoirLevelPct}% <ArrowRight size={14}/></button>
        <span>Daily water use · {summary.dailyWaterUsageLiters.toLocaleString()} L</span>
        <button className={link} onClick={() => onNavigateToTab('hardware')}>{summary.gatewayStatus.nodesOnline}/{summary.gatewayStatus.totalNodes} simulated nodes <ArrowRight size={14}/></button>
      </div>
    </div>
  );
}
